// Standalone full-vocab FP32 logits dumper for Strata .strata v1.2 (Qwen4-35B-A3B).
// Links against libq4lite_gpu.a + libq4lite_core.a without modifying upstream Strata sources.
// Output format matches Strata's --dump-logits binary header: int32[2] = {n_vocab, n_rows},
// followed by n_rows x n_vocab float32 values.

#include "strata/q4lite/q4_file.hpp"
#include "strata/kernels/ngram.hpp"
#include "q4_engine.hpp"
#include "q4_tier.hpp"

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
    std::vector<int> tokens;
};

bool load_cases_spec(const std::string& path, std::vector<CaseItem>& out) {
    std::ifstream in(path);
    if (!in) {
        std::fprintf(stderr, "strata_q4lite_dump_logits: cannot open %s\n", path.c_str());
        return false;
    }
    std::string line;
    while (std::getline(in, line)) {
        if (line.empty() || line[0] == '#') continue;
        const size_t t1 = line.find('\t');
        const size_t t2 = t1 == std::string::npos ? std::string::npos : line.find('\t', t1 + 1);
        if (t1 == std::string::npos || t2 == std::string::npos) return false;
        CaseItem item;
        item.id = line.substr(0, t1);
        item.out_path = line.substr(t1 + 1, t2 - t1 - 1);
        std::stringstream ss(line.substr(t2 + 1));
        std::string tok;
        while (std::getline(ss, tok, ',')) {
            if (!tok.empty()) item.tokens.push_back(std::atoi(tok.c_str()));
        }
        if (item.tokens.empty()) return false;
        out.push_back(std::move(item));
    }
    return !out.empty();
}

void print_usage(const char* prog) {
    std::fprintf(stderr,
                 "Usage: %s --model FILE.strata --ple-gguf PLE.gguf --cases-spec TSV "
                 "[--kv fp16|int8|fp8|k8v4|q4_0] [--chunk 256] [--max-ctx 16384] [--device 0]\n",
                 prog);
}

} // namespace

int main(int argc, char** argv) {
    using namespace strata::q4lite;

    std::string model_path, ple_path, cases_spec;
    int kv_format = 1; // int8 default
    int chunk = 256;
    int max_ctx = 16384;
    int device = 0;

    for (int i = 1; i < argc; ++i) {
        std::string a = argv[i];
        auto next = [&]() -> const char* { return (i + 1 < argc) ? argv[++i] : ""; };
        if (a == "--model") model_path = next();
        else if (a == "--ple-gguf") ple_path = next();
        else if (a == "--cases-spec") cases_spec = next();
        else if (a == "--chunk") chunk = std::max(1, std::atoi(next()));
        else if (a == "--max-ctx") max_ctx = std::max(256, std::atoi(next()));
        else if (a == "--device") device = std::atoi(next());
        else if (a == "--kv") {
            std::string v = next();
            if (v == "fp16") kv_format = 0;
            else if (v == "int8") kv_format = 1;
            else if (v == "fp8") kv_format = 2;
            else if (v == "k8v4") kv_format = 3;
            else if (v == "q4_0" || v == "q4") kv_format = 4;
            else { std::fprintf(stderr, "Unknown --kv %s\n", v.c_str()); return 2; }
        } else if (a == "--help" || a == "-h") {
            print_usage(argv[0]);
            return 0;
        } else {
            std::fprintf(stderr, "Unknown flag: %s\n", a.c_str());
            return 2;
        }
    }

    if (model_path.empty() || cases_spec.empty()) {
        print_usage(argv[0]);
        return 2;
    }

    std::vector<CaseItem> cases;
    if (!load_cases_spec(cases_spec, cases)) return 2;

    std::string err;
    Q4File f;
    if (!f.open(model_path, err)) { std::fprintf(stderr, "open model: %s\n", err.c_str()); return 1; }

    (void)cudaSetDevice(device);
    GpuModel model;
    LoadOptions lo;
    lo.device = device;
    lo.load_experts = false;
    lo.embed_on_host = false;
    if (!model.load(f, lo, err)) {
        std::fprintf(stderr, "model load: %s\n", err.c_str());
        return 1;
    }

    strata::kernels::PleTable ple;
    if (!ple_path.empty()) {
        strata::kernels::PleIoOptions rio;
        rio.mode = strata::kernels::PleIo::Mmap;
        rio.lock = false;
        if (!ple.open(ple_path, err, rio)) { std::fprintf(stderr, "open ple: %s\n", err.c_str()); return 1; }
    }

    EngineOptions eo;
    eo.max_tokens = chunk;
    eo.max_ctx = max_ctx;
    eo.kv_format = kv_format;
    eo.device = device;
    eo.capture = false;
    eo.logits_rows = chunk;
    eo.slots = 1;

    Q4Engine eng;
    if (!eng.init(model, eo, ple_path.empty() ? nullptr : &ple, err)) {
        std::fprintf(stderr, "engine init: %s\n", err.c_str());
        return 1;
    }

    const uint64_t freeb = q4_free_device_bytes(device);
    ExpertPlan plan;
    plan.vram_budget = freeb > (1024ull << 20) ? freeb - (1024ull << 20) : 0;
    if (!model.load_experts(f, plan, err)) {
        std::fprintf(stderr, "load_experts: %s\n", err.c_str());
        return 1;
    }

    const int32_t V = model.cfg.V;
    std::vector<float> lg;
    for (const auto& item : cases) {
        eng.reset();
        const int32_t total = static_cast<int32_t>(item.tokens.size());
        std::ofstream out(item.out_path, std::ios::binary | std::ios::trunc);
        if (!out) {
            std::fprintf(stderr, "cannot open output %s\n", item.out_path.c_str());
            return 1;
        }
        const int32_t hdr[2] = {V, total};
        out.write(reinterpret_cast<const char*>(hdr), sizeof(hdr));

        for (int32_t off = 0; off < total; off += chunk) {
            const int32_t n = std::min<int32_t>(chunk, total - off);
            if (!eng.forward(item.tokens.data() + off, n, n, &lg, err)) {
                std::fprintf(stderr, "forward failed on %s at %d: %s\n", item.id.c_str(), off, err.c_str());
                return 1;
            }
            out.write(reinterpret_cast<const char*>(lg.data()),
                      static_cast<std::streamsize>(static_cast<size_t>(n) * V * sizeof(float)));
        }
        out.flush();
        if (!out.good()) {
            std::fprintf(stderr, "write error on %s\n", item.out_path.c_str());
            return 1;
        }
        std::fprintf(stderr, "strata_q4lite_dump_logits: dumped %s (%d x %d f32) -> %s\n",
                     item.id.c_str(), total, V, item.out_path.c_str());
    }
    return 0;
}
