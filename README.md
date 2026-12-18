# R9700 Local LLM Benchmark (English)

Static benchmark dashboard comparing local LLM inference engines and evaluating `shelf` features on AMD Radeon AI PRO R9700 (32 GiB, `gfx1201`).

- **Live Site (English)**: https://jyohukuchan.github.io/r9700-local-llm-bench-en/
- **Japanese Version**: https://jyohukuchan.github.io/r9700-local-llm-bench/
- **Reproducibility Kit**: [Browse Repro Kit (`repro/index.html`)](./repro/index.html) / [Reproducibility Guide (`repro/REPRODUCE.md`)](./repro/REPRODUCE.md)

## Contents

1. **Inference Engine Comparison & Quantization Accuracy (1× R9700)**: Throughput, model VRAM vs KV headroom, and KV cache / PLE quantization accuracy (KLD and Top-1 agreement against BF16 reference logits) across local inference engines.
2. **Throughput by Configuration (R9700 1× / 2× / 4×)**: Continuous batching (`c = 1..16`), speculative decoding (MTP / DFlash2 · DFly2), and long-context (2Ki / 16Ki / 128Ki) performance with `shelf`.
3. **KV Cache Tiering (VRAM / RAM / NVMe SSD)**: TTFT reduction, restore bandwidth, and output parity on 16Ki / 128Ki shared-prefix reuse.
4. **Multi-Turn Agent Workload (12 sessions × 8 turns)**: Throughput, P90 interactivity, TTFT, and tiered cache hit-rate comparison under a synthetic high-KV-reuse workload.

## Notes

- This repository publishes only the static dashboard (HTML / CSS / JS) and aggregated benchmark JSON files; no model weights are redistributed.
- Please refer to the measurement notes on the dashboard page for benchmark conditions and draft model provenance.
