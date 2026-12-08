// Lightweight full-vocabulary FP32 logits dumper linked against libllama + libllama-common.
// Accepts all standard llama.cpp flags (-m, --ple, -ctk, -ctv, -fa, -ngl, -ot, -lm, -lzm, -c, -b, -ub)
// plus our own pre-parsed options:
//   --cases-spec <PATH>   TSV file: "<case_id>\t<out_f32_path>\t<comma_sep_token_ids>"
//   --chunk-size <N>      Prefill chunk size (default: 512)
//
// Each output file is row-major float32 [n_tokens, n_vocab] matching all positions 0..n_tokens-1.

#include "arg.h"
#include "common.h"
#include "llama.h"

#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <sstream>
#include <string>
#include <vector>

namespace {

struct CaseItem {
    std::string id;
    std::string out_path;
    std::vector<llama_token> tokens;
};

bool load_cases_spec(const std::string & path, std::vector<CaseItem> & out) {
    std::ifstream in(path);
    if (!in) {
        std::fprintf(stderr, "llama_dump_logits: failed to open --cases-spec %s\n", path.c_str());
        return false;
    }
    std::string line;
    while (std::getline(in, line)) {
        if (line.empty() || line[0] == '#') {
            continue;
        }
        const size_t t1 = line.find('\t');
        const size_t t2 = (t1 == std::string::npos) ? std::string::npos : line.find('\t', t1 + 1);
        if (t1 == std::string::npos || t2 == std::string::npos) {
            std::fprintf(stderr, "llama_dump_logits: malformed line in cases-spec\n");
            return false;
        }
        CaseItem item;
        item.id = line.substr(0, t1);
        item.out_path = line.substr(t1 + 1, t2 - t1 - 1);
        std::string tok_str = line.substr(t2 + 1);
        std::stringstream ss(tok_str);
        std::string tok;
        while (std::getline(ss, tok, ',')) {
            if (!tok.empty()) {
                item.tokens.push_back(static_cast<llama_token>(std::strtol(tok.c_str(), nullptr, 10)));
            }
        }
        if (item.tokens.empty()) {
            std::fprintf(stderr, "llama_dump_logits: case %s has no tokens\n", item.id.c_str());
            return false;
        }
        out.push_back(std::move(item));
    }
    return !out.empty();
}

void print_usage(int, char ** argv) {
    std::fprintf(stderr,
                 "Usage: %s --cases-spec <TSV> [--chunk-size 512] [standard llama.cpp options...]\n",
                 argv[0]);
}

} // namespace

int main(int argc, char ** argv) {
    std::string cases_spec_path;
    int32_t chunk_size = 512;
    std::vector<char *> llama_argv;
    llama_argv.push_back(argv[0]);

    for (int i = 1; i < argc; ++i) {
        if (std::strcmp(argv[i], "--cases-spec") == 0 && i + 1 < argc) {
            cases_spec_path = argv[++i];
        } else if (std::strcmp(argv[i], "--chunk-size") == 0 && i + 1 < argc) {
            chunk_size = std::max<int32_t>(1, std::atoi(argv[++i]));
        } else if (std::strcmp(argv[i], "--dump-help") == 0) {
            print_usage(argc, argv);
            return 0;
        } else {
            llama_argv.push_back(argv[i]);
        }
    }

    if (cases_spec_path.empty()) {
        print_usage(argc, argv);
        return 2;
    }

    std::vector<CaseItem> cases;
    if (!load_cases_spec(cases_spec_path, cases)) {
        return 2;
    }

    common_params params;
    if (!common_params_parse(static_cast<int>(llama_argv.size()), llama_argv.data(), params, LLAMA_EXAMPLE_COMMON, print_usage)) {
        return 1;
    }

    // Ensure sufficient batch size for chunked full-position logits extraction (batch.logits[i] = 1)
    if (params.n_batch < chunk_size) {
        params.n_batch = chunk_size;
    }
    if (params.n_ubatch < chunk_size) {
        params.n_ubatch = chunk_size;
    }

    common_init();
    llama_backend_init();

    common_init_result_ptr llama_init = common_init_from_params(params);
    llama_model * model = llama_init->model();
    llama_context * ctx = llama_init->context();
    if (!model || !ctx) {
        std::fprintf(stderr, "llama_dump_logits: failed to initialize model/context\n");
        llama_backend_free();
        return 1;
    }

    const llama_vocab * vocab = llama_model_get_vocab(model);
    const int32_t n_vocab = llama_vocab_n_tokens(vocab);
    std::fprintf(stderr, "llama_dump_logits: loaded model, n_vocab=%d, cases=%zu, chunk=%d\n",
                 n_vocab, cases.size(), chunk_size);

    llama_batch batch = llama_batch_init(chunk_size, 0, 1);

    for (const auto & item : cases) {
        llama_memory_clear(llama_get_memory(ctx), true);

        std::ofstream out(item.out_path, std::ios::binary | std::ios::trunc);
        if (!out) {
            std::fprintf(stderr, "llama_dump_logits: cannot open output %s\n", item.out_path.c_str());
            llama_batch_free(batch);
            llama_backend_free();
            return 1;
        }

        const int32_t total = static_cast<int32_t>(item.tokens.size());
        for (int32_t offset = 0; offset < total; offset += chunk_size) {
            const int32_t n = std::min<int32_t>(chunk_size, total - offset);
            batch.n_tokens = n;
            for (int32_t i = 0; i < n; ++i) {
                batch.token[i] = item.tokens[offset + i];
                batch.pos[i] = offset + i;
                batch.n_seq_id[i] = 1;
                batch.seq_id[i][0] = 0;
                batch.logits[i] = 1;
            }
            const int32_t rc = llama_decode(ctx, batch);
            if (rc != 0) {
                std::fprintf(stderr, "llama_dump_logits: llama_decode failed rc=%d on case %s at offset %d\n",
                             rc, item.id.c_str(), offset);
                llama_batch_free(batch);
                llama_backend_free();
                return 1;
            }
            for (int32_t i = 0; i < n; ++i) {
                const float * logits = llama_get_logits_ith(ctx, i);
                if (!logits) {
                    std::fprintf(stderr, "llama_dump_logits: null logits at case %s pos %d\n",
                                 item.id.c_str(), offset + i);
                    llama_batch_free(batch);
                    llama_backend_free();
                    return 1;
                }
                out.write(reinterpret_cast<const char *>(logits), static_cast<std::streamsize>(n_vocab) * sizeof(float));
            }
        }
        out.flush();
        if (!out.good()) {
            std::fprintf(stderr, "llama_dump_logits: write error on %s\n", item.out_path.c_str());
            llama_batch_free(batch);
            llama_backend_free();
            return 1;
        }
        std::fprintf(stderr, "llama_dump_logits: dumped %s (%d x %d f32) -> %s\n",
                     item.id.c_str(), total, n_vocab, item.out_path.c_str());
    }

    llama_batch_free(batch);
    llama_init.reset();
    llama_backend_free();
    return 0;
}
