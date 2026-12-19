# R9700 Local LLM Benchmark — Reproducibility Guide (`REPRODUCE.md`)

This directory (`repro/`) ships a self-contained, host-independent kit containing every script, config template, patch, and evaluation token corpus (`cases.json`) needed to independently reproduce all benchmarks published for **AMD Radeon AI PRO R9700 (32 GiB, `gfx1201`)**.

- [Browse Reproducibility Kit (`repro/index.html`)](./index.html)
- [Back to Dashboard (`../index.html`)](../index.html)

---

## 1. Benchmark Protocol Overview

### 1.1 Speed Benchmark (Option B Unified Coding Workload)
All 9 benchmark series (8 inference engines) are evaluated with the same OpenAI-compatible `/v1/chat/completions` streaming client ([`repro/speed_bench.py`](./speed_bench.py)):

- **Concurrency Sweep (`concurrency_sweep`)**: `c = 1, 2, 4, 8, 16`
  - **Prompt / output length & sampling**: `pp2048 -> tg1024` (~2,048 prompt tokens, 1,024 max output tokens). Starting from the 2026-12-17 cycle, the benchmark uses the official HuggingFace `Qwen/Qwen4-35B-A3B` recommended sampling settings to accurately reflect real-world speculative decoding performance (2026-12-16 and earlier cycles used Greedy `temperature = 0.0`).
    - Thinking Mode (`enable_thinking=True`): `temperature=1.0`, `top_p=0.95`, `top_k=20`, `min_p=0.0`, `presence_penalty=0.0`, `repetition_penalty=1.0` (with deterministic per-request seeds)
    - Non-thinking Mode (`ctx_sweep` and RAD, `enable_thinking=False`): `temperature=0.7`, `top_p=0.80`, `top_k=20`, `min_p=0.0`, `presence_penalty=1.5`, `repetition_penalty=1.0` (with deterministic per-request seeds)
    - Engine API compatibility mapping: `shelf` omits `repetition_penalty` (strict allowlist); `hipfire` sends `repeat_penalty=1.0`; `tensorfold` (HIP Qwen4 rejects non-zero `presence_penalty`) and `yasakani` omit unsupported penalty keys; `rad` omits `repetition_penalty` so `presence_penalty` takes effect cleanly.
  - **Option B reasoning limit** All configurations except RAD use `reasoning_effort = "high"` with a reasoning budget of up to 512 of the 1,024 output tokens.
    - `shelf` uses `reasoning_budget_tokens: 512`, `reasoning_close_mode: "hard"`, `answer_reserve_tokens: 512` and `presence_penalty: 0.0`.
    - `llama.cpp`, `radiance`, `strata_balanced`, `strata_gsq_rco`: `reasoning_budget_tokens: 512`
    - `hipfire`: `max_think_tokens: 512`
    - `yasakani`, `tensorfold`: `thinking_budget: 512` (`ignore_eos` is strictly kept `false` for `yasakani`; `presence_penalty` must not be non-zero for `tensorfold`)
    - RAD v0.77.2 does not support `thinking_budget`. For concurrency and autoregressive (AR) tests, only RAD used `enable_thinking=False`. The other configurations allowed up to 512 reasoning tokens. This difference affects the generated content and limits direct speed comparisons. All long-context tests disabled thinking. `chat_template_kwargs={"enable_thinking": false}`
  - **Prompt diversity**: Rotates across 16 diverse coding + unit-test tasks (Python, C++20, Rust, TypeScript) with unique `request_id` markers to eliminate prefix-cache skew.
  - **Code output verification gate**: Splits streamed output into reasoning (`reasoning_content` or inline `<think>...</think>`) vs final `content` and verifies that non-reasoning output contains real code syntax.
  - **Repeats**: 2 runs at `c = 1, 2`; 1 run at `c = 4, 8, 16` (median reported).
  - **Universal early-stop cutoff (`< 10.0 tok/s/user`)**: Evaluates ascending concurrency levels and stops immediately after any level falls below `10.0 tok/s/user`, marking higher concurrency levels `skipped_low_user_tps: true` ([`repro/cutoff.py`](./cutoff.py)).
  - **`shelf` single-server launch**: Runs `c = 1..16` and `ctx_sweep` on a single unified server in clean default launch mode (`--max-concurrent-requests 16 --prefill-chunk 2048 --max-num-batched-tokens 2048 --kv-cache-dtype rotg4:k4v4`, delegating built-in MTP enablement and draft depth to `shelf-server` defaults) to match production serving configuration.
  - **Top-3 Speculative `c=1` Engines AR Baseline**: After all 9 series finish speculative measurements, the top 3 engines by speculative `c=1` decode speed are automatically re-measured in pure non-speculative (AR) mode under identical `pp2048 -> tg1024` conditions and plotted in a dedicated comparison chart.
- **Long-Context Sweep (`ctx_sweep`)**: `2Ki (2048)`, `16Ki (16384)`, `128Ki (131072)` at `c = 1`
  - **Settings**: `tg = 128`, `chat_template_kwargs: {"enable_thinking": false}` (without `reasoning_effort`), and Non-thinking Mode official recommended sampling (`temperature=0.7, top_p=0.80, top_k=20, min_p=0.0, presence_penalty=1.5, repetition_penalty=1.0`, safely omitting unsupported penalty keys per engine) to measure pure prefill and long-context decode scaling.
  - **Repeats**: 2 runs at `2Ki` and `16Ki`; 1 run at `128Ki`.

### 1.2 Quantization Accuracy (Full-Vocab FP64 KLD & Top-1, Strictly No PPL)
- **Reference model**: Official [`Qwen/Qwen4-35B-A3B`](https://huggingface.co/Qwen/Qwen4-35B-A3B) pinned at revision `849378c8db0d4537b7c6731738147378729d8920` (`bfloat16`, `attn_implementation="eager"`, `use_cache=False`).
- **Metrics**: Full-vocabulary (`vocab_size = 248,320`) **FP64 KL divergence `KL(softmax(ref_bf16) || softmax(cand))`** and **Top-1 token agreement**. Perplexity (PPL) is intentionally excluded.
- **Evaluation corpus**: Included [`repro/cases.json`](./cases.json) (8 synthetic cases, 20,841 total tokens, SHA-256 `b2bc9f51fac0c513dddce42ffcaebc501cee4fa4e820420b19ec2d61df171827`).
  - **Core 6 (4,325 tokens)**: `en_prose_129` (751), `ja_prose_129` (657), `zh_tech_257` (730), `sql_code_1025` (1,555), `arithmetic_65` (55), `structured_257` (577)
  - **Long 8K (16,516 tokens)**: `rust_code_257` (8,256), `python_code_513` (8,260)
- **KV Quantization Accuracy Sweep**: Compares each engine's uncompressed KV baseline (`bf16`/`f16`/`fp16`) against every supported quantized KV format (accuracy only, no speed). Effective bpw is computed as `uncompressed_bits * format_bytes / uncompressed_bytes` (`hipfire` uses a 32-bit baseline because its `bf16` flag stores FP32 K/V; all other engines use 16-bit baselines).
- **PLE / N-gram Quantization Accuracy Sweep**: Holds KV format fixed per engine and sweeps available PLE formats (`bf16`, `q8_0`, `q5_1`, `iq4_nl`, `q4`, `ple8`, `ple4`) to isolate PLE quantization impact.
- **BF16 Noise Floor Reference Band (Unquantized Baseline)**: On `Qwen4-35B-A3B` (256-expert MoE), even completely unquantized BF16 execution carries an inherent **`0.010–0.013` nats** noise floor (20,841-position weighted; **`0.018–0.024` nats** 8-case macro). See **Section 5.1** for the exact model-agnostic definition, layer-streaming protocol, and empirical reference values.

---

## 2. Environment Prerequisites

| Component | Benchmark Environment |
| --- | --- |
| GPU | AMD Radeon AI PRO R9700 (32 GiB VRAM, `gfx1201`) |
| ROCm | ROCm 10.2 (point `$ROCM_PATH` to your ROCm 10.2 installation) |
| OS | Linux 24.04 LTS |
| Python | Python 3.11+ (speed client uses Python stdlib only; KLD evaluation and BF16 reference generation require `numpy`, `torch`, `safetensors`, `transformers`, `accelerate`) |

All commands below use portable environment placeholders with zero host-specific paths:

```bash
export ROCM_PATH="${ROCM_PATH:-/usr/local/rocm}"      # Point to your ROCm 10.2 installation
export WORKDIR="$PWD/r9700_bench_work"                # Local scratch/output directory
export REPRO_DIR="$PWD/repro"                         # Path to this repro/ directory
export R9700_DEVICE="0"                               # Target R9700 GPU index or device ID
export HSA_ENABLE_SDMA=0
export LD_LIBRARY_PATH="$ROCM_PATH/lib:${LD_LIBRARY_PATH:-}"
mkdir -p "$WORKDIR"
```

---

## 3. Quickstart with the Portable CLI

Run from the site root (the parent directory of `repro/`):

```bash
# 1. Verify repro/cases.json SHA-256 and all 8 cases / 20,841 tokens (CPU-only, stdlib-only)
PYTHONPATH=. python3 -m repro.run_bench verify-cases

# 2. Inspect machine-readable build, model, speed, KLD, or Section 2/3/4 templates
PYTHONPATH=. python3 -m repro.run_bench print-cmd --engine shelf
PYTHONPATH=. python3 -m repro.run_bench print-cmd --engine yasakani --section speed
PYTHONPATH=. python3 -m repro.run_bench print-cmd --section section2

# 3. Run the Option B speed matrix against any running OpenAI-compatible server
PYTHONPATH=. python3 -m repro.run_bench speed \
  --engine shelf \
  --base-url http://127.0.0.1:18195 \
  --model qwen4-35b-a3b \
  --out "$WORKDIR/shelf_speed.json"

# 4. Score dumped full-vocab logits against a local BF16 reference directory (FP64 KLD & Top-1)
PYTHONPATH=. python3 -m repro.run_bench kld \
  --bf16-dir "$WORKDIR/bf16_ref" \
  --dump-dir "$WORKDIR/shelf_dumps" \
  --format psqual \
  --out "$WORKDIR/shelf_kld.json"
```

---

## 4. All 9 Series (8 Engines): Repos, Builds, Models & Launch Commands

See [`repro/engine_specs.json`](./engine_specs.json) for the complete machine-readable manifest.

| Series ID | Public Repository | Commit SHA | Public Model (HuggingFace) | Bundled Configs / Patches / Logits Tools |
| --- | --- | --- | --- | --- |
| `shelf` | `https://github.com/kusuriya-labs/shelf` | `c4d04e82f` | `kusuriya-labs/Qwen4-35B-A3B-EXL3-INT8` (`--revision 4bpw`: `050b7b1e9d59` + `--revision ple-ngram4`: `1aa74eeb07a6`; `ple-ngram6` / `ple-ngram8` also available) | No patches / built-in `shelf-bench quality --dump-prefill` |
| `llama.cpp` | `https://github.com/ggml-org/llama.cpp` | `055a5ff6d` | `unsloth/Qwen4-35B-A3B-GGUF` (`85a51187d937`) | [`tools/llama_dump_logits.cpp`](./tools/llama_dump_logits.cpp) |
| `radiance` | `https://codeberg.org/StillDeadcode/radiance` | `127f16478` | `davetha/Qwen4-35B-A3B-Radiance-IQ4R-V4` (`f661a8896662`) | [`configs/radiance_bench.yaml`](./configs/radiance_bench.yaml), [`configs/radiance_kld.yaml`](./configs/radiance_kld.yaml), [`tools/radiance_kld_convert.py`](./tools/radiance_kld_convert.py) |
| `strata_balanced` | `https://github.com/Niko1221/Strata` | `1503ce9f3` | `strata-engine/Qwen4-35B-A3B-Strata` (`e41f36377985`) | [`configs/strata_q4lite_bench.json`](./configs/strata_q4lite_bench.json), [`configs/strata_q4lite_component.json`](./configs/strata_q4lite_component.json), [`tools/strata_q4lite_dump_logits.cpp`](./tools/strata_q4lite_dump_logits.cpp) |
| `strata_gsq_rco` | `https://github.com/Niko1221/Strata` | `1503ce9f3` | `ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF` (`e16ce2d2a5dd`) + 3 local CPU conversion steps | [`patches/strata_q4lite_iq2s_and_spec_logits.patch`](./patches/strata_q4lite_iq2s_and_spec_logits.patch), [`configs/strata_gsq_rco_bench.json`](./configs/strata_gsq_rco_bench.json) |
| `yasakani` | `https://github.com/yasakani-dev/yasakani` | `7b9bbee21` | `yasakani-dev/Qwen4-35B-A3B-YASAKANI` (`20fc66ac7e7f`) | [`tools/yasakani_dump_logits.py`](./tools/yasakani_dump_logits.py) |
| `hipfire` | `https://github.com/warpfront/hipfire` (`beta`) | `de2a5eeef` | `hipfire-models/qwen4-35b-a3b` (`93a9708c2e11`) or local quantize via official recipe | [`tools/hipfire_qwen4_dump_logits.rs`](./tools/hipfire_qwen4_dump_logits.rs) |
| `tensorfold` | `https://github.com/ashhart/TensorFold` | `7a1019d38` | `TensorFold/Qwen4-35B-A3B-TFQ-4.05` (`00db803b63c0`) + `RadixArk/Qwen4-35B-A3B-Dflash2` (Apache-2.0) | [`tools/tensorfold_hip_dump_logits.zig`](./tools/tensorfold_hip_dump_logits.zig) |
| `rad` | `https://github.com/metaspartan/RAD` | `127aac0a4` | `kusuriya-labs/Qwen4-35B-A3B-EXL3-INT8` (`--revision 4bpw` + `--revision ple-ngram4`, identical weights to `shelf`) | [`tools/rad_qwen4_dump_logits.rs`](./tools/rad_qwen4_dump_logits.rs) |

### 4.1 `shelf`
Download `--revision 4bpw` (3 quantized base shards, 18.23 GiB) and `--revision ple-ngram4` (`ngram_manifest.json` + `table_0000..0015.safetensors`, 10.10 GiB; `ple-ngram6` / `ple-ngram8` also available) from `kusuriya-labs/Qwen4-35B-A3B-EXL3-INT8` into the same `$MODEL_DIR`.

```bash
# Build
cmake -S "$SHELF_SRC" -B "$SHELF_BUILD" -G Ninja -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_CXX_COMPILER="$ROCM_PATH/lib/llvm/bin/clang++" \
  -DCMAKE_HIP_COMPILER="$ROCM_PATH/lib/llvm/bin/clang++" \
  -DCMAKE_PREFIX_PATH="$ROCM_PATH" -DAMDGPU_TARGETS=gfx1201 -DCMAKE_HIP_ARCHITECTURES=gfx1201 \
  -DSHELF_ROCM_ROOT="$ROCM_PATH" -DSHELF_BUILD_BENCHMARKS=ON -DSHELF_BUILD_TESTS=OFF -DSHELF_HIP_GRAPH=ON
cmake --build "$SHELF_BUILD" --target shelf-compute shelf-bench shelf-server-stage -j 16

# Unified Single-Server Launch: c=1,2,4,8,16 + ctx_sweep (prefill-chunk 2048)
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 LD_LIBRARY_PATH="$SHELF_BUILD:$ROCM_PATH/lib" \
  python3 "$SHELF_BUILD/shelf-server" --model-dir "$MODEL_DIR" --compute "$SHELF_BUILD/shelf-compute" \
  --model qwen4-35b-a3b --host 127.0.0.1 --port 18195 --device 0 \
  --max-concurrent-requests 16 --max-seq-len 131072 --max-num-batched-tokens 2048 --prefill-chunk 2048 \
  --prefix-cache 0 --kv-cache-dtype rotg4:k4v4
# In another terminal:
PYTHONPATH=. python3 -m repro.run_bench speed --engine shelf --base-url http://127.0.0.1:18195 \
  --concurrency 1,2,4,8,16 --contexts 2048,16384,131072 --max-concurrency 16 --out "$WORKDIR/shelf_speed.json"
```

### 4.2 `llama.cpp`
```bash
cmake -S "$LLAMA_SRC" -B "$LLAMA_SRC/build" -G Ninja -DCMAKE_BUILD_TYPE=Release \
  -DBUILD_SHARED_LIBS=ON -DGGML_HIP=ON -DAMDGPU_TARGETS=gfx1201 -DCMAKE_HIP_ARCHITECTURES=gfx1201 \
  -DGGML_HIP_ROCWMMA_FATTN=ON -DCMAKE_PREFIX_PATH="$ROCM_PATH" -DLLAMA_BUILD_TESTS=OFF -DLLAMA_BUILD_EXAMPLES=OFF
cmake --build "$LLAMA_SRC/build" --target llama-server llama-bench llama -j 16
g++ -O3 -std=c++17 -I"$LLAMA_SRC/include" -I"$LLAMA_SRC/ggml/include" -I"$LLAMA_SRC/common" \
  "$REPRO_DIR/tools/llama_dump_logits.cpp" -L"$LLAMA_SRC/build/bin" -Wl,-rpath,"$LLAMA_SRC/build/bin" \
  -lllama-common -lllama -lggml -lggml-base -lpthread -o "$LLAMA_SRC/build/bin/llama_dump_logits"

# Launch speed server
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 LD_LIBRARY_PATH="$LLAMA_SRC/build/bin:$ROCM_PATH/lib" \
  "$LLAMA_SRC/build/bin/llama-server" --model "$LLAMA_MODEL_GGUF" --load-mode mmap --lazy-mode on \
  -ot per_layer_token_embd=CPU --spec-type draft-mtp --spec-draft-n-max 2 -fa on -ngl 99 \
  -ctk q8_0 -ctv q8_0 -c 131072 -np 16 -kvu --host 127.0.0.1 --port 18191
```

### 4.3 `radiance`
```bash
cmake -S "$RADIANCE_SRC" -B "$RADIANCE_SRC/build" -G Ninja -DCMAKE_BUILD_TYPE=Release \
  -DRAD_BUILD_TESTS=OFF -DRAD_GPU_TARGETS=gfx1201 -DAMDGPU_TARGETS=gfx1201 \
  -DCMAKE_HIP_ARCHITECTURES=gfx1201 -DCMAKE_PREFIX_PATH="$ROCM_PATH" -DCMAKE_HIP_COMPILER="$ROCM_PATH/llvm/bin/clang++"
cmake --build "$RADIANCE_SRC/build" --target radiance libr4d libgeneric libquant libref libavx -j 16
mkdir -p "$RADIANCE_SRC/build/radiance_home/architectures"
"$ROCM_PATH/llvm/bin/clang++" -O3 -DNDEBUG -std=gnu++20 -fPIC -shared \
  -Wno-c99-extensions -Wno-gnu-compound-literal-initializer -Wno-unused-parameter -Wno-missing-field-initializers \
  -DRAD_DEFAULT_HOME="\"$RADIANCE_SRC/build/radiance_home\"" -I"$RADIANCE_SRC/abi" -I"$RADIANCE_SRC/build/rad_include" \
  "$RADIANCE_SRC/arch/qwen4exp_fp8/qwen4exp_fp8.cpp" \
  -o "$RADIANCE_SRC/build/radiance_home/architectures/qwen4exp_fp8.so"

# Render config and launch speed server
export RADIANCE_HOME="$RADIANCE_SRC/build/radiance_home"
export RADIANCE_MODEL_RAD="$MODEL_DIR/qwen4-35b-a3b-iq4r-v4.rad"
envsubst < "$REPRO_DIR/configs/radiance_bench.yaml" > "$WORKDIR/radiance_bench.yaml"
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 \
  "$RADIANCE_SRC/build/bin/radiance" --config "$WORKDIR/radiance_bench.yaml"
```

### 4.4 `strata_balanced` (`strata-q4-lite`)
To preserve `--parallel 16` in Strata's `server.py` for a source-built `strata-q4-lite` binary without modifying upstream code, place the bundled unsigned component manifest [`configs/strata_q4lite_component.json`](./configs/strata_q4lite_component.json) under `STRATA_COMPONENTS_DIR`.

```bash
cmake -G Ninja -S "$STRATA_SRC/engine/src/q4lite" -B "$STRATA_SRC/build-hip-q4lite" \
  -DCMAKE_BUILD_TYPE=Release -DQ4LITE_HIP=ON -DQ4LITE_HIP_ARCH=gfx1201 \
  -DQ4LITE_VENDORED_ZSTD=ON -DCMAKE_CXX_FLAGS=-DSTRATA_GGUF_MAIN_DISABLED=1 \
  -DCMAKE_PREFIX_PATH="$ROCM_PATH" -DCMAKE_HIP_COMPILER="$ROCM_PATH/llvm/bin/clang++"
cmake --build "$STRATA_SRC/build-hip-q4lite" --target strata-q4-lite -j 16

# Build standalone logits dumper (repro/tools/strata_q4lite_dump_logits.cpp)
g++ -O3 -DNDEBUG -std=gnu++20 -DSTRATA_GGUF_MAIN_DISABLED=1 -DQ4LITE_VERSION=\"0.1.75.2\" \
  -DSTRATA_GDN_PAIR_GROUPED=1 -DSTRATA_KV_FP8=1 -DSTRATA_USE_HIP=1 -DSTRATA_VERIFY_MAX_T=16 \
  -DSTRATA_WITH_LOOP=1 -DSTRATA_WMMA_GFX11=1 -DUSE_PROF_API=1 -D__HIP_PLATFORM_AMD__=1 \
  -include "$STRATA_SRC/engine/include/strata/hip_compat/cuda_runtime.h" \
  -I"$STRATA_SRC/build-hip-q4lite/strata_geometry" -I"$STRATA_SRC/engine/include" \
  -I"$STRATA_SRC/engine/src/q4lite" -I"$STRATA_SRC/engine/src/ling32" \
  -I"$STRATA_SRC/engine/include/strata/hip_compat" -isystem "$ROCM_PATH/include" \
  -c "$REPRO_DIR/tools/strata_q4lite_dump_logits.cpp" -o "$STRATA_SRC/build-hip-q4lite/strata_q4lite_dump_logits.o"
"$ROCM_PATH/llvm/bin/clang++" -O3 -DNDEBUG --rocm-path="$ROCM_PATH" --hip-link --offload-arch=gfx1201 \
  "$STRATA_SRC/build-hip-q4lite/strata_q4lite_dump_logits.o" "$STRATA_SRC/build-hip-q4lite/libq4lite_gpu.a" \
  "$STRATA_SRC/build-hip-q4lite/libq4lite_core.a" "$STRATA_SRC/build-hip-q4lite/libstrata_zstd_dec.a" \
  -L"$ROCM_PATH/lib" -Wl,-rpath,"$ROCM_PATH/lib" -lamdhip64 -lpthread -ldl -lstdc++ -lm \
  -o "$STRATA_SRC/build-hip-q4lite/strata_q4lite_dump_logits"

# Stage unsigned component manifest and launch speed server
export STRATA_COMPONENTS_DIR="$WORKDIR/strata_components"
mkdir -p "$STRATA_COMPONENTS_DIR/shapes/q4_lite/engine/0.1.75-linux-hip"
cp "$REPRO_DIR/configs/strata_q4lite_component.json" \
   "$STRATA_COMPONENTS_DIR/shapes/q4_lite/engine/0.1.75-linux-hip/engine-component.json"
envsubst < "$REPRO_DIR/configs/strata_q4lite_bench.json" > "$WORKDIR/strata_q4lite_bench.json"
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 PYTHONPATH="$STRATA_SRC/terminal" \
  STRATA_COMPONENTS_DIR="$STRATA_COMPONENTS_DIR" \
  python3 "$STRATA_SRC/terminal/serve/server.py" --engine strata --config "$WORKDIR/strata_q4lite_bench.json" \
  --host 127.0.0.1 --port 18193
```

### 4.5 `strata_gsq_rco` (`GSQ-RCO IQ3_S`)
Apply the bundled patch [`patches/strata_q4lite_iq2s_and_spec_logits.patch`](./patches/strata_q4lite_iq2s_and_spec_logits.patch) before building (enables `--dump-logits` along `--spec-oracle`/`--spec-follow` in `generate.cpp`; the earlier `IQ2_S` `X(22)` hunk was merged upstream in `7f7dda380`).

```bash
git -C "$STRATA_SRC" apply "$REPRO_DIR/patches/strata_q4lite_iq2s_and_spec_logits.patch"
cmake -S "$STRATA_SRC/engine" -B "$STRATA_SRC/build-hip" -G Ninja -DCMAKE_BUILD_TYPE=Release \
  -DSTRATA_ENABLE_HIP=ON -DSTRATA_ENABLE_CUDA=OFF -DCMAKE_HIP_ARCHITECTURES=gfx1201 \
  -DSTRATA_GEOMETRY=q4_lite -DSTRATA_BUILD_TESTS=OFF -DCMAKE_PREFIX_PATH="$ROCM_PATH" \
  -DCMAKE_HIP_COMPILER="$ROCM_PATH/llvm/bin/clang++"
cmake --build "$STRATA_SRC/build-hip" --target strata -j 16

# Required 3-step CPU-only GGUF -> q4_lite conversion
python3 "$STRATA_SRC/terminal/tools/qwen4_split_gguf.py" \
  --gguf "$MODEL_DIR/Qwen4-35B-A3B-GSQ-RCO-IQ3_S-00001-of-00002.gguf" \
  --out "$MODEL_DIR/qwen4-35b-a3b-gsq-rco-trunk40.gguf"
python3 "$STRATA_SRC/terminal/tools/iq_pack.py" \
  --gguf "$MODEL_DIR/qwen4-35b-a3b-gsq-rco-trunk40.gguf" \
  --out "$MODEL_DIR/pack-trunk40" --compat-bf16
python3 "$STRATA_SRC/terminal/tools/make_profile.py" --no-base --n-layer 40 --n-expert 256 \
  --out "$MODEL_DIR/expert-profile.bin"

# Launch speed server
envsubst < "$REPRO_DIR/configs/strata_gsq_rco_bench.json" > "$WORKDIR/strata_gsq_rco_bench.json"
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 STRATA_NO_ARENA_THP=1 \
  PYTHONPATH="$STRATA_SRC/terminal" python3 "$STRATA_SRC/terminal/serve/server.py" \
  --engine strata --config "$WORKDIR/strata_gsq_rco_bench.json" --host 127.0.0.1 --port 18197
```

### 4.6 `yasakani` (OpenAI HTTP + DFlash2)
Throughput benchmarks launch YASAKANI's OpenAI-compatible HTTP server (`python3 -m yasakani serve`) with DFlash2 enabled, `rotg4` KV, and `fp8_pinned` PLE (`c = 1` only). The Python environment must have `numpy` and `tiktoken` installed.

```bash
cmake -S "$YASAKANI_SRC" -B "$YASAKANI_SRC/build_hip" -G Ninja -DCMAKE_BUILD_TYPE=Release \
  -DYSKN_HIP=ON -DROCM_ROOT="$ROCM_PATH" -DYSKN_HIP_ARCHITECTURES=gfx1201 \
  -DYSKN_WITH_QWEN4=ON -DYSKN_QWEN4_CLI=ON -DCMAKE_PREFIX_PATH="$ROCM_PATH"
cmake --build "$YASAKANI_SRC/build_hip" --target qwen4_cli yskn_qwen4 yskn -j 16

# Launch OpenAI-compatible HTTP server with DFlash2
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 \
  PYTHONPATH="$YASAKANI_SRC/python" \
  LD_LIBRARY_PATH="$YASAKANI_SRC/build_hip/bin:$ROCM_PATH/lib" \
  YASAKANI_QWEN4_DLL="$YASAKANI_SRC/build_hip/bin/libyskn_qwen4.so" \
  python3 -m yasakani serve \
    --model-dir "$YASAKANI_MODEL_DIR" \
    --dll "$YASAKANI_SRC/build_hip/bin/libyskn_qwen4.so" \
    --dflash2 "$YASAKANI_MODEL_DIR/q4_dflash2_q8.yskn" \
    --draft on --kv-mode rotg4 --ple-mode fp8_pinned \
    --max-ctx 131072 --prefix-cache-mb 0 --host 127.0.0.1 --port 18194

# Run Option B speed benchmark from another terminal (c=1 only; pass model directory basename)
PYTHONPATH=. python3 -m repro.run_bench speed \
  --engine yasakani --base-url http://127.0.0.1:18194 \
  --model "$(basename "$YASAKANI_MODEL_DIR")" --out "$WORKDIR/yasakani_speed.json"
```

### 4.7 `hipfire` (`beta` branch)
Single-GPU continuous batching requires `HIPFIRE_SERVE_VMM_BATCH=1`. Set `--continuous-batch-size 8` so all routed experts stay VRAM-resident on a 32 GiB R9700.

```bash
cp "$REPRO_DIR/tools/hipfire_qwen4_dump_logits.rs" \
   "$HIPFIRE_SRC/crates/hipfire-arch-qwen4/examples/qwen4_dump_logits.rs"
(cd "$HIPFIRE_SRC" && ROCR_VISIBLE_DEVICES="" HIP_VISIBLE_DEVICES="" cargo build --release --locked \
  -p hipfire-cli -p hipfire-daemon -p hipfire-quantize -p hipfire-arch-qwen4 \
  --features hipfire-arch-qwen4/lab --example qwen4_kld --example qwen4_dump_logits --bins)

# Launch speed server
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 \
  HIPFIRE_HOME="$WORKDIR/hipfire_home" \
  HIPFIRE_DAEMON_BIN="$HIPFIRE_SRC/target/release/daemon" \
  HIPFIRE_KV_MODE=fp8 HIPFIRE_REPLAY_BACKEND=hip HIPFIRE_SERVE_VMM_BATCH=1 \
  "$HIPFIRE_SRC/target/release/hipfire" serve 127.0.0.1:18196 \
  --model "$HIPFIRE_MODEL_HFQ" --kv-mode fp8 --max-seq 131072 --spec auto --continuous-batch-size 8
```

TensorFold and RAD require separate server profiles. Run the concurrency profile with `--contexts none`. Stop the server, restart it with the `ctx_sweep` command from `print-cmd --section speed`, and run the client with `--concurrency none`.

### 4.8 `tensorfold` (TFQ v6 + Zig 0.17.0 Native HIP)
Use absolute paths for source and work directories. Set `QWEN4_TOK_DIR` to the directory containing the Qwen4 `tokenizer.json` and `chat_template.jinja` files.

Requires Zig 0.17.0 (`HSA_OVERRIDE_GFX_VERSION` must remain unset). Because HIP KV cache is fixed to 16-bit BF16 with per-stream DeltaNet buffers, `concurrency_sweep` (`--context 3456 --parallel 16`, fitting max rendered prompt + 1,024 output tokens within 32 GiB R9700 VRAM alongside DFlash2) and `ctx_sweep` (`--context 131072 --parallel 1`) are launched as two separate server profiles.

```bash
(cd "$TENSORFOLD_SRC" && unset HSA_OVERRIDE_GFX_VERSION && ROCR_VISIBLE_DEVICES="" HIP_VISIBLE_DEVICES="" \
  zig build -Dgpu=gfx1201 -Dhipcc="$ROCM_PATH/bin/hipcc")
mkdir -p "$TENSORFOLD_SRC/zig-out/native-hip/share/tensorfold/tokenizers/qwen4-ultra" && cp "$QWEN4_TOK_DIR/tokenizer.json" "$QWEN4_TOK_DIR/chat_template.jinja" "$TENSORFOLD_SRC/zig-out/native-hip/share/tensorfold/tokenizers/qwen4-ultra/"
(set -eo pipefail; unset HSA_OVERRIDE_GFX_VERSION; export ROCR_VISIBLE_DEVICES="" HIP_VISIBLE_DEVICES=""; src=$(mktemp -d); trap 'rm -rf -- "$src"' EXIT; git -C "$TENSORFOLD_SRC" archive HEAD | tar -x -C "$src"; cd "$src"; cp "$REPRO_DIR/tools/tensorfold_hip_dump_logits.zig" zig/tests/flashnext_hip/main.zig; zig build tf-flashnext-hip-test -Dhip=true -Dhip-arch=gfx1201 -Dhipcc="$ROCM_PATH/bin/hipcc" -Doptimize=ReleaseFast; cp zig-out/bin/tf-flashnext-hip-test "$TENSORFOLD_SRC/zig-out/native-hip/bin/tensorfold_hip_dump_logits")

# Launch speed server (concurrency_sweep: c=1..16, ctx=3456)
unset HSA_OVERRIDE_GFX_VERSION
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 \
  LD_LIBRARY_PATH="$ROCM_PATH/lib" \
  TENSORFOLD_HIP="$ROCM_PATH/lib/libamdhip64.so" \
  TENSORFOLD_MEMORY_RESERVE_GIB=0.5 \
  "$TENSORFOLD_SRC/zig-out/native-hip/bin/tensorfold-native" serve "$TENSORFOLD_MODEL_DIR" \
  --host 127.0.0.1 --port 18198 --name qwen4-35b-a3b --device 0 \
  --context 3456 --parallel 16 --prompt-cache-gib 0 --checkpoint-slots 0 \
  --no-update-check --drafter "$DRAFT_QWEN4_DF2"
```

### 4.9 `rad` (metaspartan/RAD + EXL3-INT8)
Loads the exact same `kusuriya-labs/Qwen4-35B-A3B-EXL3-INT8` (`4bpw` + `ple-ngram4`) checkpoint as `shelf` with zero conversion. Uses `--q8` + `RAD_HC_Q8=1` to preserve HC/PLE projection accuracy and DFlash2 (`--dflash2 "$DRAFT_QWEN4_DF2"`, auto-quantized to `Q8_0` on load) as the primary drafter. Uses two server profiles (`concurrency_sweep`: `--ctx 4096 --max-seqs 16`; `ctx_sweep`: `--ctx 135168 --max-seqs 1`) to fit static per-slot KV in 32 GiB VRAM, with `RAD_PREFIX_CACHE=0`, `RAD_MFLASHKV=0`, and `RAD_SUFFIX_CORPUS_TOKENS=0` to prevent cross-request caching.

```bash
(cd "$RAD_SRC" && ROCR_VISIBLE_DEVICES="" HIP_VISIBLE_DEVICES="" ROCM_PATH="$ROCM_PATH" RAD_ARCH=gfx1201 RAD_JOBS=16 bash kernels/rocm/build.sh)
(set -eo pipefail; unset HSA_OVERRIDE_GFX_VERSION; export ROCR_VISIBLE_DEVICES="" HIP_VISIBLE_DEVICES=""; src=$(mktemp -d); trap 'rm -rf -- "$src"' EXIT; git -C "$RAD_SRC" archive HEAD | tar -x -C "$src"; cd "$src"; cp "$RAD_SRC/kernels/rocm/librad_ops.so" kernels/rocm/; cp "$REPRO_DIR/tools/rad_qwen4_dump_logits.rs" crates/rad-core/examples/; CARGO_TARGET_DIR="$RAD_SRC/target" ROCM_PATH="$ROCM_PATH" RAD_BACKEND=rocm RUSTFLAGS="-C link-arg=-Wl,-rpath,$ROCM_PATH/lib" cargo build --release --locked -p rad-serve --bin rad -p rad-core --example rad_qwen4_dump_logits -j 16)
unset HSA_OVERRIDE_GFX_VERSION

# Launch speed server (concurrency_sweep: c=1..16, ctx=4096)
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 \
  LD_LIBRARY_PATH="$RAD_SRC/kernels/rocm:$ROCM_PATH/lib" \
  RAD_PREFIX_CACHE=0 RAD_MFLASHKV=0 RAD_SUFFIX_CORPUS_TOKENS=0 RAD_HC_Q8=1 \
  "$RAD_SRC/target/release/rad" serve -m "$MODEL_DIR" --model-name qwen4-35b-a3b \
  --port 18199 --gpus 0 --no-vision --no-mflashkv --q8 --kv-cache tq4 --ctx 4096 --max-seqs 16 \
  --dflash2 "$DRAFT_QWEN4_DF2"
```

---

## 5. BF16 Reference Logits Generation & KLD / KV / PLE Accuracy Sweeps

Because `logits.safetensors` is 9.64 GiB (above static hosting limits), regenerate it deterministically on an 80 GiB-class GPU (with automatic CPU PLE offload) or a multi-GPU host using [`repro/generate_bf16_ref.py`](./generate_bf16_ref.py):

```bash
python3 repro/generate_bf16_ref.py \
  --model-id Qwen/Qwen4-35B-A3B \
  --revision 849378c8db0d4537b7c6731738147378729d8920 \
  --cases-file repro/cases.json \
  --out-dir "$WORKDIR/bf16_ref"
```

Verify the generated `manifest.json` (`cases_sha256`, per-case `token_count`, `input_token_ids_sha256`, and `next_token_top1_accuracy`) against [`repro/expected_bf16_ref_meta.json`](./expected_bf16_ref_meta.json).

Inspect exact per-engine logits-dump commands via `PYTHONPATH=. python3 -m repro.run_bench print-cmd --section kld`, then score with `python3 -m repro.run_bench kld`:

- `shelf`: `--format psqual` (`SHELF_QWEN4_35B_MEGAKERNEL=1`; KV sweep: `bf16`, `fp8`, `rotg4:k5v4`, `rotg4:k4v4`)
- `llama.cpp`: `--format raw_f32` (KV sweep: `f16`, `q8_0`, `q4_0`, `iq4_nl`; PLE sweep: `bf16`, `q8_0`, `q5_1`, `iq4_nl`)
- `radiance`: Convert BF16 reference with `python3 repro/tools/radiance_kld_convert.py`, run `radiance --config radiance_kld.yaml`, and score with `--format radiance_kld_out --radiance-ref-json ...` (KV sweep: `bf16`, `i8`, `i6r`, `i4r`)
- `strata_balanced`: `--format strata_bin` (KV sweep: `fp16`, `int8`, `k8v4`, `q4_0`; PLE sweep: `q8_0`, `q4`)
- `strata_gsq_rco`: `--format strata_bin` (KV sweep: `fp16`, `int8`, `fp8`, `k8v4`, `q4_0`)
- `yasakani`: `--format raw_f32 --dump-manifest "$OUT_DIR/yasakani_dump_manifest.json"` (KV sweep: `bf16`, `rotg4`; PLE sweep: `ple8`, `ple4`; no draft loaded during accuracy evaluation)
- `hipfire`: `--format raw_f32 --dump-manifest "$OUT_DIR/dump_manifest.json"` (KV sweep: `bf16`, `fp8`, `q8`)
- `tensorfold`: `--format raw_f32` ([`tools/tensorfold_hip_dump_logits.zig`](./tools/tensorfold_hip_dump_logits.zig), fixed `bf16` KV)
- `rad`: `--format raw_f32 --dump-manifest "$OUT_DIR/dump_manifest.json"` ([`tools/rad_qwen4_dump_logits.rs`](./tools/rad_qwen4_dump_logits.rs), `RAD_SCREEN_LM_HEAD=0`, KV sweep: `f16`, `tq4`, `tq3`)

PLE is fixed to `fp8` for TensorFold and `ngram4` for RAD. Generate the TensorFold input TSV as follows.

```bash
export OUT_DIR="$WORKDIR/tensorfold_logits"
mkdir -p "$OUT_DIR"
export CASES_TSV="$OUT_DIR/cases.tsv"
python3 - "$REPRO_DIR/cases.json" "$OUT_DIR" > "$CASES_TSV" <<'PYTHON'
import json, sys
from pathlib import Path
for case in json.loads(Path(sys.argv[1]).read_text())["cases"]:
    print(case["id"], Path(sys.argv[2]) / (case["id"] + ".f32"), ",".join(map(str, case["token_ids"])), sep="\t")
PYTHON
```

### 5.1 BF16 Noise Floor Measurement (Model-Agnostic Layer-by-Layer Streaming)

To interpret quantized KLD measurements accurately, we define a model-agnostic, engine-independent **Dual-Anchor BF16 Noise Floor** reproducible on a single 32 GiB GPU via the bundled [`repro/measure_bf16_noise_floor.py`](./measure_bf16_noise_floor.py):

- **(1) BF16 Precision Floor (`kld_floor_bf16_vs_fp32`)**: `KL(FP32_strict || BF16_full_eager)` with `allow_tf32=False` and `float32_matmul_precision="highest"`. Directly measures the intrinsic rounding uncertainty of BF16 weights and arithmetic relative to strict IEEE-754 FP32 (non-zero even on short sequences `L <= 256` and independent of chunk size or inference engine).
- **(2) BF16 Implementation / Execution-Order Floor (`kld_floor_bf16_impl`)**: `KL(BF16_full_eager || BF16_chunk256)` (chunked prefill reduction order) and `KL(BF16_full_eager || BF16_full_sdpa)` (attention kernel implementation, plus ROCm/PyTorch version delta). Measures unavoidable drift when weights remain completely unquantized in BF16 and only kernels or chunking order change.
- **Layer-by-Layer Streaming Protocol (Scales to 180B/200B+ on 1× 32 GiB GPU)**: After loading `embed_tokens` and pre-gathering only the unique PLE / N-gram rows referenced by `cases.json` (shrinking 40.96 GiB to 39.5 MiB), the evaluator streams decoder layers `l = 0 .. L-1` one layer at a time: load layer `l` in BF16 -> execute all BF16 variants -> cast layer `l` in-place to strict FP32 and run `FP32_strict` -> free layer `l`. Peak VRAM stays under `< 12 GiB`, making the exact same methodology applicable from 35B to 180B/200B+ models on a single 32 GiB GPU.

```bash
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0   python3 repro/measure_bf16_noise_floor.py     --model-dir "$QWEN4_BF16_DIR"     --ref-dir "$WORKDIR/bf16_ref"     --vocab-file "$WORKDIR/vocab-v1.json"     --output "$WORKDIR/bf16_noise_floor.json"
```

#### `Qwen/Qwen4-35B-A3B` (rev `849378c`) Empirical Reference (8 cases / 20,841 positions, valid vocab `248,077`, FP64, `T = 1.0`)

| Metric / Pair | Weighted Mean KLD (nats) | 8-Case Macro KLD | Top-1 Match | Notes (40-layer MoE top-8 router flips, etc.) |
| --- | ---: | ---: | ---: | --- |
| **(1) `FP32_strict` vs `BF16_full_eager`** | **0.01253** | 0.02333 | 97.10% | 40-layer mean router flip **49.9%** (L0 `33.6%`, peak `70.5%` @ L34) |
| `FP32_strict` vs `BF16_existing_ref` | **0.01306** | 0.02415 | 97.12% | Against saved official BF16 reference |
| **(2) `BF16_full_eager` vs `BF16_chunk256`** | **0.01061** | 0.01861 | 97.48% | 40-layer mean router flip **42.0%** (`L <= 256` exact `0.000000` / `100.00%`) |
| **(2) `BF16_full_eager` vs `BF16_full_sdpa`** | **0.00963** | 0.01794 | 97.48% | 40-layer mean router flip **39.3%** (L0-L2 `0.00%`, amplifies from L3 QSA) |
| `BF16_existing_ref` vs `BF16_full_eager` | **0.01086** | 0.02043 | 97.40% | ROCm / PyTorch version delta alone in native BF16 |
| **BF16 Noise Floor Band (Summary)** | **0.010-0.013** | **0.018-0.024** | **97.1-97.5%** | Sanity check: FP32 logits cast to BF16 only = `0.000097` (`99.46%`) |

---

## 6. Section 2 (`shelf` Config Throughput: 1× / 2× / 4× R9700)

Current profiles cover Qwen4-35B-A3B (one and two GPUs), Mistral 5 Nano (two GPUs) and Qwen3.8-Flash-Next (four GPUs). Mistral 5 uses TP=2 DCP with shelf and 1:1 layer splitting with llama.cpp.

### 6.1 Public HuggingFace Model Mapping
| Variable | HuggingFace Repository |
| --- | --- |
| `$MODEL_QWEN4_35B` | `kusuriya-labs/Qwen4-35B-A3B-EXL3-INT8` (`--revision 4bpw` + `--revision ple-ngram4` in the same directory; `ple-ngram6` / `ple-ngram8` also available) |
| `$DRAFT_QWEN4_DF2` | Upstream `RadixArk/Qwen4-35B-A3B-Dflash2` is licensed under `Apache-2.0` (verified on 2026-12-07); not redistributed—obtain from upstream and quantize locally as needed |
| `$MODEL_MISTRAL5_NANO_EXL3` | `kusuriya-labs/NemoChonk-Nano-95B-A7B-Preview-EXL3-INT8` (`--revision 3.25bpw`; attribution: `2026 - Mistral`, Mistral 5 Ecosystem Open-Weight License) |
| `$MODEL_MISTRAL5_NANO_MXFP4` | `mistralai/NemoChonk-Nano-95B-A7B-Preview` (official MXFP4+BF16 weights; attribution: `2026 - Mistral`, Mistral 5 Ecosystem Open-Weight License) |
| `$MODEL_QWEN38_FLASH_NEXT` | `kusuriya-labs/Qwen3.8-Flash-Next-EXL3-INT8` (`--revision 4bpw` + `--revision ple-ngram4`; evaluated on 4× R9700 TP4 Persistent Megakernel topology) |
| `$MODEL_MISTRAL5_NANO_GGUF` | llama.cpp `b4db4ebf88` · `convert_hf_to_gguf.py --mistral-format --outtype q8_0` · MXFP4 + Q8_0 + MTP |

### 6.2 Historical Hy4-Flash configurations through 2026-12-19

| Variable | Source |
| --- | --- |
| `$MODEL_HY4_FLASH` / `$ENGRAM_HY4` | `kusuriya-labs/Hy4-flash-EXL3-INT8` (`--revision 4bpw` / `--revision engram-ngram4`, separate `--engram-dir`) |
| `$DFLY2_HY4` | `kusuriya-labs/Hy4-flash-EXL3-INT8` (`--revision dfly-4bpw`, separate `--dfly-dir`) |

#### `Hy4-Flash` 4× R9700 Placement JSON Generation
Generate `owners-tp4.json` with `tools/hy4_flash/placement.py` from `kusuriya-labs/shelf`:

```bash
# TP4 / EP1 (owners-tp4.json)
python3 "$SHELF_SRC/tools/hy4_flash/placement.py" \
  --model "$MODEL_HY4_FLASH" --draft "$DFLY2_HY4" \
  --tensor-parallel 4 --capacity 32 32 32 32 \
  --tokens 4096 --max-concurrent-requests 16 --output owners-tp4.json
```

### 6.3 `--serve-stdio` JSONL Protocol & OpenAI HTTP Reproduction
- `shelf-compute --serve-stdio` (and `shelf-compute mistral5 serve`) accepts one JSON request per line on stdin and streams JSONL responses on stdout. For Mistral 5 Nano, `shelf-compute mistral5 serve` enables built-in MTP (K=3 + Unified Dyn-K), DCP, and FP8 KV+DSA by default (AR comparison passes `--mtp-drafts 0`).
- To reproduce over HTTP, pass the same engine flags through `shelf-server --compute ./build/shelf-compute ...` and run `PYTHONPATH=. python3 -m repro.run_bench speed --engine shelf --base-url ...`.

---

## 7. Section 3 (KV Cache Tiering) & Section 4 (Multi-Turn Agent Workload)

- **Build flags** (per `docs/user/build.md` in `kusuriya-labs/shelf`):
  - `-DSHELF_ENABLE_KV_TIER=ON -DSHELF_KV_TIER_DIR="$KV_TIER_DIR" -DSHELF_BUILD_BENCHMARKS=ON`
- **Common runtime settings**:
  - Benchmark commands: `shelf-bench kv-tier` / `shelf-bench multi-turn`
  - KV format: `--kv-cache-dtype rotg4:k4v4:s0`
  - L3 I/O backend: native `io_uring` async direct I/O on bare metal (automatic fallback to `O_DIRECT` synchronous I/O when `io_uring` is unavailable)
  - Tier budgets: `--l1-checkpoints 4`, `--l2-mib 2048` (Host RAM), `--l3-mib 8192` (fast NVMe SSD, `--l3-dir "$WORKDIR/kv_tier_l3"`)
Synchronous fallback requires a `kv-tier` build that can perform synchronous reads and writes without creating a ring.

- **Section 3 (KV Tiering: `shelf-bench kv-tier`)**: Shared `16Ki` / `128Ki` prefix + 128 new suffix tokens comparing Cold (recompute), L1 VRAM, L2 RAM, and L3 NVMe SSD on TTFT, effective prefill, restore bandwidth, and output parity.
- **Section 4 (Multi-Turn Agent Workload: `shelf-bench multi-turn`)**: Synthetic `12 sessions × 8 turns` workload with a distinct `16Ki` initial prefix per session, 128 input / 128 output tokens per turn, `c = 4` concurrency, `--prefix-cache-policy geometric`, 4 L1 checkpoint slots, 2048 MiB L2 RAM, and 8192 MiB L3 SSD across 4 modes (`cache_off`, `l1_only`, `l1_l2_ram`, `l1_l2_l3_ssd`). When `shelf-bench multi-turn --help` exposes `--mtp`, the harness automatically passes `--mtp` (delegating draft depth to the model default), falling back to AR on older binaries.

```bash
# Section 3: KV Cache Tiering
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 \
  "$SHELF_BUILD/shelf-bench" kv-tier \
  --model-dir "$MODEL_QWEN4_35B" \
  --prompt-corpus "$PROMPT_CORPUS" --suffix-corpus "$SUFFIX_CORPUS" \
  --out "$WORKDIR/kv_tier.json" \
  --contexts 16384,131072 --suffix-tokens 128 --max-new 16 \
  --kv-cache-dtype rotg4:k4v4:s0 \
  --l1-checkpoints 4 --l2-mib 2048 --l3-mib 8192 \
  --l3-dir "$WORKDIR/kv_tier_l3" --device 0

# Section 4: Multi-Turn Agent Workload
ROCR_VISIBLE_DEVICES="$R9700_DEVICE" HSA_ENABLE_SDMA=0 \
  "$SHELF_BUILD/shelf-bench" multi-turn \
  --model-dir "$MODEL_QWEN4_35B" \
  --prompt-corpus "$PROMPT_CORPUS" --suffix-corpus "$SUFFIX_CORPUS" \
  --out "$WORKDIR/multi_turn.json" \
  --mode all --sessions 12 --turns 8 \
  --prefix-tokens 16384 --turn-prompt-tokens 128 --turn-gen-tokens 128 \
  --max-conc 4 --l1-checkpoints 4 --l2-mib 2048 --l3-mib 8192 \
  --kv-cache-dtype rotg4:k4v4:s0 --prefix-cache-policy geometric \
  --l3-dir "$WORKDIR/kv_tier_l3" --device 0
```
