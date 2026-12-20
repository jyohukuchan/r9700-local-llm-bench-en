"""Common speed benchmark client (Option B code workload: think<=512 + code>=512 on pp2048->tg1024).

Uses Python standard library HTTP streaming (OpenAI-compatible /v1/chat/completions) across all
9 R9700 benchmark series (shelf, llama.cpp, radiance, strata_balanced, strata_gsq_rco, yasakani, hipfire, tensorfold, rad).

Key protocol rules:
- ``concurrency_sweep`` (pp2048 -> tg1024): Option B (except RAD v0.77.2, which disables thinking; other engines use ``reasoning_effort="high"``
  and 512-token thinking budget via each engine's native parameter -> <=512 think + >=512 real code).
- ``ctx_sweep`` (2Ki / 16Ki / 128Ki, tg128): ``chat_template_kwargs={"enable_thinking": False}``
  so short 128-token context-scaling decode generates pure code without consuming the budget in ``<think>``.
- Universal early-stop: ascending concurrency levels stop immediately after any level with
  ``user_decode_tps < MIN_USER_DECODE_TPS`` (10.0 tok/s/user), marking all larger levels skipped.
"""

from __future__ import annotations

import json
import math
import re
import statistics
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Sequence

from .bench_config import (
    CONCURRENCY_LEVELS,
    CONCURRENCY_OUTPUT_TOKENS,
    CONCURRENCY_PROMPT_TOKENS,
    CONCURRENCY_REPEATS_BY_LEVEL,
    CONTEXT_LENGTHS,
    CTX_SWEEP_ENABLE_THINKING,
    CTX_SWEEP_OUTPUT_TOKENS,
    CTX_SWEEP_REPEATS_BY_LENGTH,
    MIN_USER_DECODE_TPS,
    REASONING_EFFORT,
    SAMPLING_MODE,
    SAMPLING_PARAMS,
    SAMPLING_PARAMS_NON_THINKING,
    SAMPLING_PARAMS_THINKING,
    THINKING_BUDGET_TOKENS,
    TRIAL_WARMUP_SPIKE_RATIO,
    WARMUP_STAGE2_MAX_OUTPUT_TOKENS,
    WARMUP_STAGE2_MAX_PROMPT_TOKENS,
)
from .cutoff import (
    make_skipped_concurrency_cell,
    should_stop_concurrency_sweep,
)

CTX_CODE_VERIFY_RETRY_SEED_SHIFT = 500
CONC_CODE_VERIFY_RETRY_SEED_SHIFT = 500
CV_WARN_THRESHOLD_PCT = 10.0


def percentile(values: Sequence[Any], q: float) -> float | None:
    """Linear-interpolated percentile used by the daily and development benches."""
    ordered = sorted(float(v) for v in values if v is not None and math.isfinite(float(v)))
    if not ordered:
        return None
    if len(ordered) == 1:
        return round(ordered[0], 3)
    idx = (len(ordered) - 1) * float(q)
    lo = int(math.floor(idx))
    hi = int(math.ceil(idx))
    value = ordered[lo] + (idx - lo) * (ordered[hi] - ordered[lo])
    return round(value, 3)


def compute_cv_pct(values: Sequence[Any]) -> float:
    """Return the sample coefficient of variation in percent (0 for fewer than two samples)."""
    clean = [float(v) for v in values if v is not None and math.isfinite(float(v))]
    if len(clean) < 2:
        return 0.0
    mean_value = statistics.mean(clean)
    if mean_value <= 0.0:
        return 0.0
    return round(100.0 * statistics.stdev(clean) / mean_value, 3)


def _itl_gaps_ms(timings: Sequence[Any]) -> list[float]:
    """Collect inter-update gaps from relative per-request streaming timestamps."""
    gaps: list[float] = []
    for timing in timings:
        timestamps = sorted(float(v) for v in (getattr(timing, "token_timestamps_s", ()) or ()))
        gaps.extend((b - a) * 1000.0 for a, b in zip(timestamps, timestamps[1:]) if b > a)
    return gaps


def _mean_accept_from_stats(stats: list[dict[str, Any]]) -> float | None:
    """Normalize and pool both speculative-stat spellings to mean accepted length tau."""
    if not stats:
        return None
    rounds = 0
    accepted = 0
    for stat in stats:
        if stat.get("rounds") is not None:
            rounds += int(stat.get("rounds", 0))
            accepted += int(stat.get("accepted_tokens", 0))
        else:
            rounds += int(stat.get("draft_rounds", 0))
            accepted += int(stat.get("accepted_drafts", 0))
    return round(accepted / rounds, 3) if rounds > 0 else None


def _itl_fields(timings: Sequence[Any], *, include_itl: bool = True) -> dict[str, Any]:
    """Build backward-compatible ITL/update-gap fields from streaming timings."""
    gaps = _itl_gaps_ms(timings)
    stats: list[dict[str, Any]] = []
    for timing in timings:
        spec_stats = getattr(timing, "speculative_stats", None)
        if isinstance(spec_stats, dict):
            stats.append(spec_stats)
    one_to_one = include_itl and not stats
    p50 = percentile(gaps, 0.50)
    p95 = percentile(gaps, 0.95)
    p99 = percentile(gaps, 0.99)
    tau = _mean_accept_from_stats(stats)
    return {
        "itl_1to1": one_to_one,
        "itl_p50_ms": p50 if one_to_one else None,
        "itl_p95_ms": p95 if one_to_one else None,
        "itl_p99_ms": p99 if one_to_one else None,
        "update_gap_p50_ms": p50,
        "update_gap_p95_ms": p95,
        "update_gap_p99_ms": p99,
        "itl_samples": len(gaps),
        "mean_accept": tau,
        "mean_accept_length_tau": tau,
    }

# 16 diverse real coding tasks derived from Track B (prepare_prompts.py),
# spanning Python, C++20, Rust, and TypeScript (full implementations + comprehensive unit tests).
CODING_TASKS: tuple[tuple[str, str, str], ...] = (
    (
        "py_lru_cache",
        "Python",
        "Write a complete Python implementation of an LRU cache using a doubly linked list and hash map "
        "with O(1) get, put, delete, and resize operations, strict type annotations, and comprehensive pytest unit tests.",
    ),
    (
        "cpp_ring_buffer",
        "C++20",
        "Implement a thread-safe bounded ring buffer in C++20 with RAII guards, non-blocking try_push/try_pop, "
        "batch drain, and comprehensive unit tests covering wrap-around and contention.",
    ),
    (
        "py_async_bench",
        "Python",
        "Write a Python asyncio benchmark runner that collects TTFT, inter-token latency, p50/p90/p95 percentiles, "
        "separate reasoning vs content token rates, writes JSON atomically, and includes full unit tests.",
    ),
    (
        "cpp_radix_prefix_tree",
        "C++20",
        "Implement a radix prefix tree with reference-counted page eviction, longest-prefix lookup, "
        "copy-on-write node splitting, and comprehensive C++20 unit tests.",
    ),
    (
        "cpp_jsonl_protocol",
        "C++20",
        "Write a complete C++20 JSONL protocol parser and state machine handling ping, stats, generate, "
        "cancel, and shutdown messages with malformed-input recovery and unit tests.",
    ),
    (
        "rust_crc32_slab",
        "Rust",
        "Implement a CRC32-verified slab allocator in Rust with 4KiB alignment checks, free-extent coalescing, "
        "corruption detection, and comprehensive cargo unit tests.",
    ),
    (
        "py_schema_cli",
        "Python",
        "Write a complete Python CLI that validates benchmark snapshot JSON files against a v1.1 schema, "
        "rejects NaN/Inf and forbidden fields, merges updates non-destructively, and includes unit tests.",
    ),
    (
        "cpp_spec_controller",
        "C++20",
        "Implement an adaptive speculative decoding controller in C++20 tracking EMA acceptance rate "
        "with hysteresis thresholds, high-concurrency draft caps, telemetry snapshots, and unit tests.",
    ),
    (
        "ts_svg_line_chart",
        "TypeScript",
        "Write a complete TypeScript SVG line chart component with responsive scales, hover tooltips, "
        "dashed comparison series, null-gap handling, dark/light theme variables, and unit tests.",
    ),
    (
        "cpp_batch_scheduler",
        "C++20",
        "Implement a continuous batching scheduler in C++20 supporting prefill chunking, decode interleaving, "
        "banker's algorithm KV admission control, preemption rollback, and unit tests.",
    ),
    (
        "py_tp_parity_tests",
        "Python",
        "Write a Python verification suite with pytest checking multi-GPU tensor-parallel logits parity, "
        "FP64 KL divergence, cosine similarity, top-1 agreement, and drift reporting.",
    ),
    (
        "cpp_paged_kv_alloc",
        "C++20",
        "Implement a paged KV cache block allocator in C++20 with OOM rollback, atomic page sharing "
        "across concurrent requests, watermark accounting, and unit tests.",
    ),
    (
        "cpp_cli_parser",
        "C++20",
        "Write a complete C++20 command-line parser with strict numeric bounds checking, enum validation, "
        "structured error messages, usage formatting, and comprehensive unit tests.",
    ),
    (
        "py_multitier_sim",
        "Python",
        "Implement a multi-tier KV cache simulator (VRAM/RAM/NVMe) in Python with SLRU eviction, "
        "bandwidth modeling, hit-rate and latency breakdown reporting, and unit tests.",
    ),
    (
        "cpp_raii_staging_pool",
        "C++20",
        "Write a complete C++20 RAII lease guard and mutex-protected aligned staging buffer pool "
        "for zero-leak async O_DIRECT I/O with backpressure and unit tests.",
    ),
    (
        "rust_greedy_sampler",
        "Rust",
        "Implement a deterministic greedy token sampler, thinking-budget closing-tag injector, "
        "and EOS filter in Rust with comprehensive unit tests for boundary cases.",
    ),
)

_REFERENCE_CODE_MODULES: tuple[str, ...] = (
    """\
// Reference C++20 module {idx} (req {req_id}): aligned slab lease & admission guard.
namespace bench_mod_{idx} {{
struct SlotBudget {{
    uint32_t slot_id = {idx};
    uint32_t prompt_tokens = 0;
    uint32_t max_new_tokens = 1024;
    uint32_t thinking_budget = 512;
    bool active = false;
}};

class AdmissionController {{
public:
    explicit AdmissionController(size_t max_pages) : capacity_(max_pages) {{}}
    bool try_reserve(uint32_t req, size_t pages) noexcept {{
        if (used_ + pages > capacity_) return false;
        used_ += pages;
        leases_.emplace_back(req, pages);
        return true;
    }}
    void release_last() noexcept {{
        if (leases_.empty()) return;
        used_ -= leases_.back().second;
        leases_.pop_back();
    }}
    size_t free_pages() const noexcept {{ return capacity_ - used_; }}
private:
    size_t capacity_;
    size_t used_ = 0;
    std::vector<std::pair<uint32_t, size_t>> leases_;
}};
}} // namespace bench_mod_{idx}
""",
    """\
# Reference Python module {idx} (req {req_id}): streaming latency & percentile tracker.
from dataclasses import dataclass
from typing import Sequence

@dataclass(frozen=True)
class LatencySample_{idx}:
    request_id: int
    ttft_ms: float
    decode_tps: float
    reasoning_tokens: int
    content_tokens: int

def summarize_percentiles_{idx}(values: Sequence[float]) -> dict[str, float]:
    ordered = sorted(float(v) for v in values)
    if not ordered:
        return {{"p50": 0.0, "p90": 0.0, "p95": 0.0}}
    def _pick(q: float) -> float:
        pos = min(len(ordered) - 1, max(0, int(round(q * (len(ordered) - 1)))))
        return round(ordered[pos], 3)
    return {{"p50": _pick(0.50), "p90": _pick(0.90), "p95": _pick(0.95)}}
""",
    """\
// Reference Rust module {idx} (req {req_id}): CRC32 extent descriptor and bounds check.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Extent_{idx} {{
    pub offset_bytes: u64,
    pub length_bytes: u64,
    pub crc32: u32,
}}

impl Extent_{idx} {{
    pub fn is_page_aligned(&self) -> bool {{
        (self.offset_bytes & 4095) == 0 && (self.length_bytes & 4095) == 0
    }}

    pub fn checksum_step(acc: u32, word: u64) -> u32 {{
        let mixed = word.wrapping_mul(0x9E37_79B9_7F4A_7C15).rotate_left(13);
        acc ^ (mixed as u32) ^ ((mixed >> 32) as u32)
    }}
}}
""",
    """\
// Reference TypeScript module {idx} (req {req_id}): SVG chart path & gap segmenter.
export interface SeriesPoint_{idx} {{
  readonly xLabel: string;
  readonly value: number | null;
  readonly skipped?: boolean;
}}

export function splitContiguousSegments_{idx}(
  points: readonly SeriesPoint_{idx}[]
): SeriesPoint_{idx}[][] {{
  const segments: SeriesPoint_{idx}[][] = [];
  let current: SeriesPoint_{idx}[] = [];
  for (const pt of points) {{
    if (pt.value === null || !Number.isFinite(pt.value)) {{
      if (current.length > 0) {{
        segments.push(current);
        current = [];
      }}
      continue;
    }}
    current.push(pt);
  }}
  if (current.length > 0) segments.push(current);
  return segments;
}}
""",
)

_CODE_SYNTAX_RE = re.compile(
    r"(?:```|\b(?:def|class|fn|pub|struct|impl|enum|trait|template|namespace|typename|"
    r"function|interface|const|let|var|return|import|export|from|async|await|typedef|"
    r"using|constexpr|noexcept|assert|pytest|match|mod|use)\b|"
    r"#include\b|std::|->|=>|::|;\s*$|\{\s*$)",
    re.MULTILINE,
)


def verify_code_output(content_text: str) -> bool:
    """Return True when non-reasoning content is non-empty and contains real code syntax."""
    stripped = (content_text or "").strip()
    if not stripped:
        return False
    return _CODE_SYNTAX_RE.search(stripped) is not None


CODE_VERIFY_EXCERPT_MAX_BYTES = 2048


def _truncate_utf8_bytes(text: str | None, max_bytes: int = CODE_VERIFY_EXCERPT_MAX_BYTES) -> str:
    """Truncate ``text`` to at most ``max_bytes`` UTF-8 bytes without splitting code points."""
    if not text or max_bytes <= 0:
        return ""
    raw = text.encode("utf-8", errors="replace")
    if len(raw) <= max_bytes:
        return text
    return raw[:max_bytes].decode("utf-8", errors="ignore")


def _build_code_verify_failure_record(
    rt: "RequestTiming",
    *,
    engine: str | None,
    sweep: str,
    level: int,
    rep: int,
    attempt: int,
    retry_recovered: bool | None = None,
) -> dict[str, Any]:
    rec: dict[str, Any] = {
        "timestamp_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "engine": engine,
        "sweep": sweep,
        "level": int(level),
        "rep": int(rep),
        "attempt": int(attempt),
        "slot": rt.slot,
        "request_id": rt.request_id,
        "task_id": rt.task_id,
        "prompt_tokens": int(rt.prompt_tokens),
        "completion_tokens": int(rt.completion_tokens),
        "reasoning_tokens_est": int(rt.reasoning_tokens_est),
        "content_tokens_est": int(rt.content_tokens_est),
        "reasoning_chars": int(rt.reasoning_chars),
        "content_chars": int(rt.content_chars),
        "finish_reason": rt.finish_reason,
        "code_output_verified": False,
        "content_excerpt_2kib": _truncate_utf8_bytes(rt.content_excerpt, CODE_VERIFY_EXCERPT_MAX_BYTES),
        "reasoning_excerpt": _truncate_utf8_bytes(rt.reasoning_excerpt, CODE_VERIFY_EXCERPT_MAX_BYTES),
    }
    if retry_recovered is not None:
        rec["retry_recovered"] = bool(retry_recovered)
    return rec


def _write_code_verify_failure_diagnostics(
    diagnostics_dir: Path | None,
    new_entries: list[dict[str, Any]],
) -> Path | None:
    """Persist local-only code-verification failure diagnostics inside the private cycle directory.

    Never included in public JSON or dashboard snapshots.
    """
    if diagnostics_dir is None or not new_entries:
        return None
    out_path = Path(diagnostics_dir) / "code_output_verify_failures.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    existing: list[dict[str, Any]] = []
    if out_path.is_file():
        try:
            loaded = json.loads(out_path.read_text(encoding="utf-8"))
            if isinstance(loaded, dict) and isinstance(loaded.get("failures"), list):
                existing = list(loaded["failures"])
        except Exception:
            existing = []
    payload = {
        "schema": "local_private_code_output_verify_failures_v1",
        "private_only": True,
        "updated_utc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "failure_count": len(existing) + len(new_entries),
        "failures": existing + list(new_entries),
    }
    tmp_path = out_path.with_suffix(".json.tmp")
    tmp_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp_path.replace(out_path)
    return out_path


def build_code_prompt(target_tokens: int, seed_offset: int = 0) -> str:
    """Build a deterministic real-coding prompt sized to ~target_tokens (~2.84 chars/tok in Qwen4).

    Rotates across 16 diverse coding tasks (Python, C++20, Rust, TypeScript) and embeds
    distinct per-slot/per-repeat identifiers so prefix caching never skews measurements.
    """
    approx_chars = max(256, int(target_tokens * 2.84))
    task_idx = abs(int(seed_offset)) % len(CODING_TASKS)
    task_id, lang, task_instruction = CODING_TASKS[task_idx]
    header = (
        f"// Benchmark workload=code task={task_id} language={lang} "
        f"target_tokens={target_tokens} request_id={seed_offset}\n"
        f"{task_instruction}\n\n"
        "Reference codebase excerpts for style, interfaces, and conventions:\n\n"
    )
    footer = (
        f"\n// Final deliverable (request_id={seed_offset}, task={task_id}):\n"
        f"// Provide the complete, production-quality {lang} implementation followed by "
        "comprehensive unit tests covering normal operation, concurrency/boundary conditions, "
        "and error handling.\n"
    )
    parts = [header]
    total = len(header) + len(footer)
    block_idx = abs(int(seed_offset)) * 1000
    mod_count = len(_REFERENCE_CODE_MODULES)
    step = 0
    while total < approx_chars:
        tpl = _REFERENCE_CODE_MODULES[(task_idx + step) % mod_count]
        blk = tpl.format(idx=block_idx, req_id=seed_offset)
        parts.append(blk)
        total += len(blk)
        block_idx += 1
        step += 1
    parts.append(footer)
    return "".join(parts)


def resolve_hf_sampling_params(*, enable_thinking: bool = True) -> dict[str, int | float]:
    """Return a copy of the official HF Qwen/Qwen4-35B-A3B recommended sampling parameters."""
    src = SAMPLING_PARAMS_THINKING if enable_thinking else SAMPLING_PARAMS_NON_THINKING
    return dict(src)


def build_engine_sampling_params(
    engine: str | None,
    *,
    enable_thinking: bool = True,
    seed: int | None = None,
    sampling_mode: str = SAMPLING_MODE,
) -> dict[str, Any]:
    """Return engine-safe OpenAI /v1/chat/completions sampling parameters.

    Maps the official HF Qwen/Qwen4-35B-A3B recommended sampling sets (Thinking vs
    Non-thinking) to each engine's accepted OpenAI request schema so no engine
    returns HTTP 400/422 on unsupported keys or backend capability limits:
    - ``shelf``: sends ``temperature``, ``top_p``, ``top_k``, ``min_p``,
      ``presence_penalty``, ``seed``; omits ``repetition_penalty`` (strict allowlist rejects it).
    - ``llama.cpp`` / ``radiance`` / ``strata_balanced`` / ``strata_gsq_rco`` / generic ``None``:
      sends ``temperature``, ``top_p``, ``top_k``, ``min_p``, ``presence_penalty``,
      ``repetition_penalty``, ``seed``.
    - ``hipfire``: sends ``temperature``, ``top_p``, ``top_k``, ``min_p``, ``presence_penalty``,
      ``repeat_penalty`` (gateway forwards ``repeat_penalty``), ``seed``.
    - ``rad``: always uses Non-thinking sampling (``enable_thinking=False``); sends
      ``temperature``, ``top_p``, ``top_k``, ``min_p``, ``presence_penalty``, ``seed`` and omits
      ``repetition_penalty`` so RAD applies its presence_penalty emulation rather than forcing 1.0.
    - ``tensorfold``: sends ``temperature``, ``top_p``, ``top_k``, ``min_p``, ``seed``; omits
      ``presence_penalty`` (HIP Qwen4 backend rejects non-zero presence_penalty with HTTP 400)
      and omits ``repetition_penalty``.
    - ``yasakani``: sends ``temperature``, ``top_p``, ``top_k``, ``min_p``, ``seed``; omits
      unsupported ``presence_penalty`` / ``repetition_penalty``.
    """
    if sampling_mode == "greedy":
        out: dict[str, Any] = {"temperature": 0.0}
        if engine == "shelf":
            out["presence_penalty"] = 0.0
        if seed is not None:
            seed_int = int(seed)
            out["seed"] = seed_int if seed_int > 0 else (abs(seed_int) + 1)
        return out
    if sampling_mode != "hf_recommended":
        raise ValueError(f"Unsupported sampling_mode: {sampling_mode!r}")

    effective_thinking = bool(enable_thinking) and engine != "rad"
    base = resolve_hf_sampling_params(enable_thinking=effective_thinking)
    params: dict[str, Any] = {
        "temperature": float(base["temperature"]),
        "top_p": float(base["top_p"]),
        "top_k": int(base["top_k"]),
        "min_p": float(base["min_p"]),
    }

    if engine == "shelf":
        params["presence_penalty"] = float(base["presence_penalty"])
    elif engine in (None, "llama.cpp", "radiance", "strata_balanced", "strata_gsq_rco"):
        params["presence_penalty"] = float(base["presence_penalty"])
        params["repetition_penalty"] = float(base["repetition_penalty"])
    elif engine == "hipfire":
        params["presence_penalty"] = float(base["presence_penalty"])
        params["repeat_penalty"] = float(base["repetition_penalty"])
    elif engine == "rad":
        params["presence_penalty"] = float(base["presence_penalty"])
    elif engine in ("tensorfold", "yasakani"):
        pass
    else:
        raise ValueError(f"Unknown engine for sampling parameters: {engine!r}")

    if seed is not None:
        seed_int = int(seed)
        # Strata treats seed <= 0 as unset; normalize non-positive seeds deterministically to >= 1.
        params["seed"] = seed_int if seed_int > 0 else (abs(seed_int) + 1)

    return params


def build_engine_request_extra_body(
    engine: str | None,
    *,
    enable_thinking: bool = True,
    thinking_budget_tokens: int = THINKING_BUDGET_TOKENS,
    reasoning_effort: str = REASONING_EFFORT,
) -> dict[str, Any]:
    """Return per-engine OpenAI /v1/chat/completions thinking/budget parameters.

    - ``enable_thinking=False`` (``ctx_sweep``, tg=128):
      ``{"chat_template_kwargs": {"enable_thinking": False}}`` (no ``reasoning_effort``
      because ``shelf`` rejects combining ``reasoning_effort`` with ``enable_thinking=false``).
    - ``enable_thinking=True`` (Option B, ``concurrency_sweep``, pp2048 -> tg1024):
      Unified ``reasoning_effort="high"`` + 512-token thinking budget via each engine's native key:
      * ``shelf``: ``reasoning_budget_tokens=512``, ``reasoning_close_mode="hard"``,
        ``answer_reserve_tokens=512``
        (with ``max_tokens=1024`` -> ``resolve_thinking_budget`` yields 511 think + 1 ``</think>`` + 512 answer)
      * ``llama.cpp``, ``radiance``, ``strata_balanced``, ``strata_gsq_rco``: ``reasoning_budget_tokens=512``
      * ``hipfire``: ``max_think_tokens=512``
      * ``yasakani``, ``tensorfold``: ``thinking_budget=512``
      * ``rad``: upstream lacks server-side thinking budget, so sends ``chat_template_kwargs={"enable_thinking": False}``
        to ensure real code output within 1,024 tokens rather than unbounded ``<think>`` truncation.
    """
    if not enable_thinking:
        return {"chat_template_kwargs": {"enable_thinking": False}}

    budget = int(thinking_budget_tokens)
    effort = str(reasoning_effort)
    if engine == "shelf":
        return {
            "reasoning_effort": effort,
            "reasoning_budget_tokens": budget,
            "reasoning_close_mode": "hard",
            "answer_reserve_tokens": budget,
        }
    if engine in (None, "llama.cpp", "radiance", "strata_balanced", "strata_gsq_rco"):
        return {
            "reasoning_effort": effort,
            "reasoning_budget_tokens": budget,
        }
    if engine == "hipfire":
        return {
            "reasoning_effort": effort,
            "max_think_tokens": budget,
        }
    if engine in ("yasakani", "tensorfold"):
        return {
            "reasoning_effort": effort,
            "thinking_budget": budget,
        }
    if engine == "rad":
        return {
            "chat_template_kwargs": {"enable_thinking": False},
        }
    raise ValueError(f"Unknown engine for Option B request payload: {engine!r}")


def build_openai_chat_payload(
    model_name: str,
    prompt: str,
    *,
    max_tokens: int = CONCURRENCY_OUTPUT_TOKENS,
    ignore_eos: bool = False,
    engine: str | None = None,
    enable_thinking: bool = True,
    thinking_budget_tokens: int = THINKING_BUDGET_TOKENS,
    reasoning_effort: str = REASONING_EFFORT,
    seed: int | None = None,
    sampling_mode: str = SAMPLING_MODE,
    extra_body: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Assemble the complete JSON request payload for /v1/chat/completions."""
    payload: dict[str, Any] = {
        "model": model_name,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": int(max_tokens),
        "stream": True,
        "stream_options": {"include_usage": True},
    }
    payload.update(
        build_engine_sampling_params(
            engine,
            enable_thinking=enable_thinking,
            seed=seed,
            sampling_mode=sampling_mode,
        )
    )
    # Safety guard: yasakani's qwen4_runner.py:2257 disables thinking_budget whenever ignore_eos=True.
    effective_ignore_eos = bool(ignore_eos) and not (engine == "yasakani" and enable_thinking)
    if effective_ignore_eos:
        payload["ignore_eos"] = True
    payload.update(
        build_engine_request_extra_body(
            engine,
            enable_thinking=enable_thinking,
            thinking_budget_tokens=thinking_budget_tokens,
            reasoning_effort=reasoning_effort,
        )
    )
    if extra_body:
        payload.update(extra_body)
    return payload


@dataclass
class RequestTiming:
    prompt_tokens: int
    completion_tokens: int
    ttft_ms: float
    total_ms: float
    decode_tps: float
    prefill_tps: float
    # Relative timestamps in seconds from batch/request origin.
    t_start: float = 0.0
    t_first_tok: float | None = None
    t_end: float | None = None
    finish_reason: str | None = None
    # Separate reasoning vs content phase tracking (Option B)
    t_first_content_tok: float | None = None
    reasoning_chunks: int = 0
    reasoning_chars: int = 0
    content_chunks: int = 0
    content_chars: int = 0
    reasoning_tokens_est: int = 0
    content_tokens_est: int = 0
    reasoning_tps: float | None = None
    content_tps: float | None = None
    code_output_verified: bool | None = None
    # Local-only diagnostic metadata (never serialized into public benchmark outputs)
    request_id: int | None = None
    slot: int | None = None
    task_id: str | None = None
    content_excerpt: str | None = None
    reasoning_excerpt: str | None = None
    # Relative streaming update timestamps and optional speculative statistics.
    # They are measurement inputs only and are never emitted as raw public payloads.
    token_timestamps_s: tuple[float, ...] = ()
    speculative_stats: dict[str, Any] | None = None


def send_openai_streaming_request(
    base_url: str,
    model_name: str,
    prompt: str,
    max_tokens: int = CONCURRENCY_OUTPUT_TOKENS,
    timeout_sec: float = 480.0,
    estimated_prompt_tokens: int = CONCURRENCY_PROMPT_TOKENS,
    *,
    batch_start: float | None = None,
    ignore_eos: bool = False,
    engine: str | None = None,
    enable_thinking: bool = True,
    thinking_budget_tokens: int = THINKING_BUDGET_TOKENS,
    reasoning_effort: str = REASONING_EFFORT,
    seed: int | None = None,
    sampling_mode: str = SAMPLING_MODE,
    extra_body: dict[str, Any] | None = None,
    request_id: int | None = None,
    slot: int | None = None,
    task_id: str | None = None,
) -> RequestTiming:
    """Send one streaming /v1/chat/completions request and measure TTFT, decode TPS, and reasoning/content split."""
    url = base_url.rstrip("/") + "/v1/chat/completions"
    effective_seed = seed if seed is not None else request_id
    payload = build_openai_chat_payload(
        model_name,
        prompt,
        max_tokens=max_tokens,
        ignore_eos=ignore_eos,
        engine=engine,
        enable_thinking=enable_thinking,
        thinking_budget_tokens=thinking_budget_tokens,
        reasoning_effort=reasoning_effort,
        seed=effective_seed,
        sampling_mode=sampling_mode,
        extra_body=extra_body,
    )
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json", "Accept": "text/event-stream"},
        method="POST",
    )

    t_start_abs = time.perf_counter()
    t_first_tok_abs: float | None = None
    t_first_content_tok_abs: float | None = None
    reasoning_chunks = 0
    reasoning_chars = 0
    reasoning_parts: list[str] = []
    reasoning_excerpt_bytes = 0
    content_chunks = 0
    content_chars = 0
    content_parts: list[str] = []
    inline_in_think = False
    usage_prompt_tokens: int | None = None
    usage_completion_tokens: int | None = None
    usage_reasoning_tokens: int | None = None
    finish_reason: str | None = None
    token_times_abs: list[float] = []
    speculative_stats: dict[str, Any] | None = None

    def _record_reasoning(text: str, now: float) -> None:
        nonlocal t_first_tok_abs, reasoning_chunks, reasoning_chars, reasoning_excerpt_bytes
        if not text:
            return
        token_times_abs.append(now)
        if t_first_tok_abs is None:
            t_first_tok_abs = now
        reasoning_chunks += 1
        reasoning_chars += len(text)
        if reasoning_excerpt_bytes < CODE_VERIFY_EXCERPT_MAX_BYTES:
            reasoning_parts.append(text)
            reasoning_excerpt_bytes += len(text.encode("utf-8", errors="replace"))

    def _record_content(text: str, now: float) -> None:
        nonlocal t_first_tok_abs, t_first_content_tok_abs, content_chunks, content_chars
        if not text:
            return
        token_times_abs.append(now)
        if t_first_tok_abs is None:
            t_first_tok_abs = now
        if t_first_content_tok_abs is None:
            t_first_content_tok_abs = now
        content_chunks += 1
        content_chars += len(text)
        content_parts.append(text)

    with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
        for raw_line in resp:
            line = raw_line.decode("utf-8", errors="replace").strip()
            if not line or not line.startswith("data:"):
                continue
            data_str = line[5:].strip()
            if data_str == "[DONE]":
                break
            try:
                evt = json.loads(data_str)
            except json.JSONDecodeError:
                continue
            if isinstance(evt.get("speculative_stats"), dict):
                speculative_stats = evt["speculative_stats"]
            elif isinstance(evt.get("mtp_stats"), dict):
                speculative_stats = evt["mtp_stats"]
            usage = evt.get("usage")
            if isinstance(usage, dict):
                if usage.get("prompt_tokens") is not None:
                    usage_prompt_tokens = int(usage["prompt_tokens"])
                if usage.get("completion_tokens") is not None:
                    usage_completion_tokens = int(usage["completion_tokens"])
                comp_details = usage.get("completion_tokens_details")
                if isinstance(comp_details, dict) and comp_details.get("reasoning_tokens") is not None:
                    usage_reasoning_tokens = int(comp_details["reasoning_tokens"])
            choices = evt.get("choices") or []
            if choices:
                fr = choices[0].get("finish_reason")
                if fr is not None:
                    finish_reason = str(fr)
                delta = choices[0].get("delta") or {}
                r_txt = delta.get("reasoning_content")
                if not r_txt:
                    r_txt = delta.get("reasoning") or ""
                c_txt = delta.get("content") or ""
                now = time.perf_counter()
                if r_txt:
                    _record_reasoning(str(r_txt), now)
                if c_txt:
                    s_txt = str(c_txt)
                    # Handle servers that stream inline <think>...</think> in delta.content
                    if inline_in_think or "<think>" in s_txt or "</think>" in s_txt:
                        rem = s_txt
                        while rem:
                            if inline_in_think:
                                end_idx = rem.find("</think>")
                                if end_idx == -1:
                                    _record_reasoning(rem, now)
                                    rem = ""
                                else:
                                    _record_reasoning(rem[:end_idx], now)
                                    inline_in_think = False
                                    rem = rem[end_idx + len("</think>") :]
                            else:
                                start_idx = rem.find("<think>")
                                if start_idx == -1:
                                    _record_content(rem, now)
                                    rem = ""
                                else:
                                    _record_content(rem[:start_idx], now)
                                    inline_in_think = True
                                    rem = rem[start_idx + len("<think>") :]
                    else:
                        _record_content(s_txt, now)

    t_end_abs = time.perf_counter()
    total_s = max(1e-6, t_end_abs - t_start_abs)
    ttft_s = max(1e-6, (t_first_tok_abs - t_start_abs) if t_first_tok_abs is not None else total_s)

    origin = batch_start if batch_start is not None else t_start_abs
    t_start_rel = max(0.0, t_start_abs - origin)
    t_first_rel = max(
        t_start_rel,
        (t_first_tok_abs - origin) if t_first_tok_abs is not None else (t_end_abs - origin),
    )
    t_first_content_rel = (
        max(t_first_rel, t_first_content_tok_abs - origin)
        if t_first_content_tok_abs is not None
        else None
    )
    t_end_rel = max(t_first_rel, t_end_abs - origin)

    total_chunks = reasoning_chunks + content_chunks
    prompt_toks = usage_prompt_tokens if usage_prompt_tokens is not None else estimated_prompt_tokens
    comp_toks = usage_completion_tokens if usage_completion_tokens is not None else total_chunks
    # First token is counted in TTFT; remaining tokens measure steady decode.
    # Guard against 0/1-token completions or sub-microsecond elapsed windows inflating TPS to 1e6+.
    decode_toks = max(0, comp_toks - 1)
    if decode_toks == 0:
        decode_tps = 0.0
    elif t_first_tok_abs is None:
        decode_tps = decode_toks / total_s
    else:
        decode_dt = t_end_abs - t_first_tok_abs
        decode_tps = (decode_toks / decode_dt) if decode_dt > 1e-6 else 0.0
    prefill_tps = prompt_toks / ttft_s

    # Estimate reasoning vs content token split
    if usage_reasoning_tokens is not None:
        reasoning_tokens_est = max(0, min(comp_toks, usage_reasoning_tokens))
        content_tokens_est = max(0, comp_toks - reasoning_tokens_est)
    elif reasoning_chunks > 0 and content_chunks == 0:
        reasoning_tokens_est = comp_toks
        content_tokens_est = 0
    elif content_chunks > 0 and reasoning_chunks == 0:
        reasoning_tokens_est = 0
        content_tokens_est = comp_toks
    elif total_chunks > 0:
        r_frac = reasoning_chunks / float(total_chunks)
        reasoning_tokens_est = max(1, min(comp_toks - 1, int(round(comp_toks * r_frac)))) if comp_toks > 1 else (1 if reasoning_chunks else 0)
        content_tokens_est = max(0, comp_toks - reasoning_tokens_est)
    else:
        reasoning_tokens_est = 0
        content_tokens_est = 0

    reasoning_tps: float | None = None
    content_tps: float | None = None
    if (
        t_first_tok_abs is not None
        and t_first_content_tok_abs is not None
        and reasoning_tokens_est > 0
        and content_tokens_est > 0
    ):
        reasoning_s = t_first_content_tok_abs - t_first_tok_abs
        content_s = t_end_abs - t_first_content_tok_abs
        if reasoning_s > 1e-4:
            reasoning_tps = reasoning_tokens_est / reasoning_s
        if content_s > 1e-4:
            content_dec = max(1, content_tokens_est - 1) if content_tokens_est > 1 else content_tokens_est
            content_tps = content_dec / content_s

    content_text = "".join(content_parts)
    code_ok = verify_code_output(content_text)
    content_excerpt = _truncate_utf8_bytes(content_text, CODE_VERIFY_EXCERPT_MAX_BYTES) if not code_ok else None
    reasoning_excerpt = (
        _truncate_utf8_bytes("".join(reasoning_parts), CODE_VERIFY_EXCERPT_MAX_BYTES)
        if not code_ok
        else None
    )
    relative_token_times = tuple(max(0.0, ts - origin) for ts in token_times_abs)

    return RequestTiming(
        prompt_tokens=prompt_toks,
        completion_tokens=comp_toks,
        ttft_ms=ttft_s * 1000.0,
        total_ms=total_s * 1000.0,
        decode_tps=decode_tps,
        prefill_tps=prefill_tps,
        t_start=t_start_rel,
        t_first_tok=t_first_rel,
        t_end=t_end_rel,
        finish_reason=finish_reason,
        t_first_content_tok=t_first_content_rel,
        reasoning_chunks=reasoning_chunks,
        reasoning_chars=reasoning_chars,
        content_chunks=content_chunks,
        content_chars=content_chars,
        reasoning_tokens_est=reasoning_tokens_est,
        content_tokens_est=content_tokens_est,
        reasoning_tps=reasoning_tps,
        content_tps=content_tps,
        code_output_verified=code_ok,
        request_id=request_id,
        slot=slot,
        task_id=task_id,
        content_excerpt=content_excerpt,
        reasoning_excerpt=reasoning_excerpt,
        token_timestamps_s=relative_token_times,
        speculative_stats=speculative_stats,
    )


SERIAL_QUEUE_PARALLELISM_THRESHOLD = 1.15


def aggregate_concurrency_timings(
    timings: list[RequestTiming],
    concurrency: int,
    *,
    wall_s: float | None = None,
    serial_parallelism_threshold: float = SERIAL_QUEUE_PARALLELISM_THRESHOLD,
    expected_output_tokens: int | None = None,
) -> dict[str, Any]:
    """Aggregate per-request timings using the true global decode window [min(t_first_tok), max(t_end)].

    Eliminates both:
    - Waved-batch overestimation from dividing all tokens by (wall_s - p50_ttft_s)
    - Serial-queue inflation where queued requests keep their standalone in-flight decode_tps

    Ensures physical consistency: user_decode_tps == agg_decode_tps / concurrency.
    """
    if not timings:
        raise ValueError("timings must not be empty")
    conc = max(1, int(concurrency))

    t_starts: list[float] = []
    t_firsts: list[float] = []
    t_ends: list[float] = []
    decode_durations: list[float] = []
    total_decode_tokens = 0
    total_gen_tokens = 0
    e2e_tps_list: list[float] = []
    comp_tokens_list: list[int] = []
    prompt_tokens_list: list[int] = []
    reasoning_toks_list: list[int] = []
    content_chars_list: list[int] = []
    reasoning_tps_list: list[float] = []
    content_tps_list: list[float] = []
    code_verified_flags: list[bool] = []
    has_split_tracking = False

    for t in timings:
        t_s = float(t.t_start)
        t_ft = float(t.t_first_tok) if t.t_first_tok is not None else (t_s + t.ttft_ms / 1000.0)
        t_e = float(t.t_end) if t.t_end is not None else max(t_ft, t_s + t.total_ms / 1000.0)
        if t_ft < t_s:
            t_ft = t_s
        if t_e < t_ft:
            t_e = t_ft
        t_starts.append(t_s)
        t_firsts.append(t_ft)
        t_ends.append(t_e)
        decode_durations.append(max(1e-6, t_e - t_ft))
        comp_toks = int(t.completion_tokens)
        comp_tokens_list.append(comp_toks)
        prompt_tokens_list.append(int(t.prompt_tokens))
        total_gen_tokens += comp_toks
        total_decode_tokens += max(0, comp_toks - 1)
        e2e_tps_list.append(comp_toks / max(1e-6, t.total_ms / 1000.0))

        if (
            t.code_output_verified is not None
            or t.reasoning_chunks > 0
            or t.content_chunks > 0
            or t.reasoning_chars > 0
            or t.content_chars > 0
        ):
            has_split_tracking = True
        reasoning_toks_list.append(int(t.reasoning_tokens_est))
        content_chars_list.append(int(t.content_chars))
        if t.reasoning_tps is not None:
            reasoning_tps_list.append(float(t.reasoning_tps))
        if t.content_tps is not None:
            content_tps_list.append(float(t.content_tps))
        if t.code_output_verified is not None:
            code_verified_flags.append(bool(t.code_output_verified))

    t_first_tok_global = min(t_firsts)
    t_last_end = max(t_ends)
    raw_decode_window_s = t_last_end - t_first_tok_global
    active_decode_window_s = max(1e-6, raw_decode_window_s)

    timing_span_s = max(1e-6, t_last_end - min(t_starts))
    effective_wall_s = max(1e-6, float(wall_s) if wall_s is not None else 0.0, timing_span_s)

    if total_decode_tokens <= 0 or raw_decode_window_s <= 1e-6:
        raw_agg_decode_tps = 0.0
    else:
        raw_agg_decode_tps = total_decode_tokens / active_decode_window_s
    raw_user_decode_tps = raw_agg_decode_tps / conc
    in_flight_user_decode_tps = statistics.mean(t.decode_tps for t in timings)
    wall_tps = total_gen_tokens / effective_wall_s
    mean_e2e_tps = statistics.mean(e2e_tps_list)

    sum_decode_s = sum(decode_durations)
    effective_parallelism = sum_decode_s / active_decode_window_s
    serial_queue_detected = conc > 1 and effective_parallelism <= serial_parallelism_threshold

    ttfts = sorted(t.ttft_ms for t in timings)
    p50_ttft_ms = statistics.median(ttfts)
    p95_idx = min(len(ttfts) - 1, max(0, int(round(0.95 * (len(ttfts) - 1)))))
    p95_ttft_ms = ttfts[p95_idx]

    out: dict[str, Any] = {
        "agg_decode_tps": round(raw_agg_decode_tps, 2),
        "user_decode_tps": round(raw_user_decode_tps, 2),
        "in_flight_user_decode_tps": round(in_flight_user_decode_tps, 2),
        "wall_tps": round(wall_tps, 2),
        "mean_e2e_tps": round(mean_e2e_tps, 2),
        "effective_parallelism": round(effective_parallelism, 3),
        "serial_queue_detected": bool(serial_queue_detected),
        "active_decode_window_s": round(active_decode_window_s, 4),
        "wall_s": round(effective_wall_s, 4),
        "ttft_p50_ms": round(p50_ttft_ms, 2),
        "ttft_p95_ms": round(p95_ttft_ms, 2),
        "prefill_tps": round(sum(prompt_tokens_list) / max(1e-6, p50_ttft_ms / 1000.0), 2),
        "prompt_tokens_mean": round(statistics.mean(prompt_tokens_list), 2),
        "completion_tokens_min": min(comp_tokens_list),
        "completion_tokens_max": max(comp_tokens_list),
        "completion_tokens_mean": round(statistics.mean(comp_tokens_list), 2),
    }
    out.update(_itl_fields(timings))
    if expected_output_tokens is not None:
        early_eos = sum(1 for c in comp_tokens_list if c < expected_output_tokens)
        out["early_eos_count"] = early_eos
        out["all_reached_output_tokens"] = early_eos == 0
    if has_split_tracking:
        out["reasoning_tokens_est_mean"] = round(statistics.mean(reasoning_toks_list), 2)
        out["content_chars_min"] = min(content_chars_list)
        out["content_chars_mean"] = round(statistics.mean(content_chars_list), 2)
        if reasoning_tps_list:
            out["reasoning_tps"] = round(statistics.median(reasoning_tps_list), 2)
        if content_tps_list:
            out["content_tps"] = round(statistics.median(content_tps_list), 2)
    if code_verified_flags:
        out["code_output_verified_count"] = sum(1 for f in code_verified_flags if f)
        out["code_output_verified"] = all(code_verified_flags)
    return out


def run_concurrency_trial(
    base_url: str,
    model_name: str,
    concurrency: int,
    prompt_tokens: int = CONCURRENCY_PROMPT_TOKENS,
    output_tokens: int = CONCURRENCY_OUTPUT_TOKENS,
    trial_seed: int = 0,
    request_fn: Callable[..., RequestTiming] = send_openai_streaming_request,
    ignore_eos: bool = False,
    *,
    engine: str | None = None,
    enable_thinking: bool = True,
    thinking_budget_tokens: int = THINKING_BUDGET_TOKENS,
    reasoning_effort: str = REASONING_EFFORT,
    failure_sink: list[RequestTiming] | None = None,
) -> dict[str, Any]:
    """Run one concurrent batch of `concurrency` requests and aggregate throughput/latency."""
    t_batch_start = time.perf_counter()

    def _run_slot(slot: int) -> RequestTiming:
        req_id = trial_seed * 100 + slot
        task_id = CODING_TASKS[abs(int(req_id)) % len(CODING_TASKS)][0]
        prompt = build_code_prompt(prompt_tokens, seed_offset=req_id)
        if request_fn is send_openai_streaming_request:
            return send_openai_streaming_request(
                base_url,
                model_name,
                prompt,
                output_tokens,
                480.0,
                prompt_tokens,
                batch_start=t_batch_start,
                ignore_eos=ignore_eos,
                engine=engine,
                enable_thinking=enable_thinking,
                thinking_budget_tokens=thinking_budget_tokens,
                reasoning_effort=reasoning_effort,
                request_id=req_id,
                slot=slot,
                task_id=task_id,
            )
        slot_start_rel = max(0.0, time.perf_counter() - t_batch_start)
        rt = request_fn(
            base_url,
            model_name,
            prompt,
            output_tokens,
            480.0,
            prompt_tokens,
        )
        if rt.t_first_tok is None or rt.t_end is None:
            rt = RequestTiming(
                prompt_tokens=rt.prompt_tokens,
                completion_tokens=rt.completion_tokens,
                ttft_ms=rt.ttft_ms,
                total_ms=rt.total_ms,
                decode_tps=rt.decode_tps,
                prefill_tps=rt.prefill_tps,
                t_start=slot_start_rel,
                t_first_tok=slot_start_rel + (rt.ttft_ms / 1000.0),
                t_end=slot_start_rel + (rt.total_ms / 1000.0),
                finish_reason=rt.finish_reason,
                t_first_content_tok=rt.t_first_content_tok,
                reasoning_chunks=rt.reasoning_chunks,
                reasoning_chars=rt.reasoning_chars,
                content_chunks=rt.content_chunks,
                content_chars=rt.content_chars,
                reasoning_tokens_est=rt.reasoning_tokens_est,
                content_tokens_est=rt.content_tokens_est,
                reasoning_tps=rt.reasoning_tps,
                content_tps=rt.content_tps,
                code_output_verified=rt.code_output_verified,
                request_id=rt.request_id if rt.request_id is not None else req_id,
                slot=rt.slot if rt.slot is not None else slot,
                task_id=rt.task_id if rt.task_id is not None else task_id,
                content_excerpt=rt.content_excerpt,
                reasoning_excerpt=rt.reasoning_excerpt,
                token_timestamps_s=getattr(rt, "token_timestamps_s", ()),
                speculative_stats=getattr(rt, "speculative_stats", None),
            )
        else:
            if rt.request_id is None:
                rt.request_id = req_id
            if rt.slot is None:
                rt.slot = slot
            if rt.task_id is None:
                rt.task_id = task_id
        return rt

    timings: list[RequestTiming] = []
    with ThreadPoolExecutor(max_workers=concurrency) as pool:
        futs = [pool.submit(_run_slot, slot) for slot in range(concurrency)]
        for fut in as_completed(futs):
            timings.append(fut.result())
    t_batch_end = time.perf_counter()

    if failure_sink is not None:
        for t in sorted(timings, key=lambda x: (-1 if x.slot is None else int(x.slot))):
            if t.code_output_verified is False:
                failure_sink.append(t)

    wall_s = max(1e-6, t_batch_end - t_batch_start)
    return aggregate_concurrency_timings(
        timings,
        concurrency=concurrency,
        wall_s=wall_s,
        expected_output_tokens=output_tokens,
    )


def _has_measurable_decode_window(samples: list[RequestTiming], min_window_s: float = 0.005) -> bool:
    """Return True when every sample spans at least ``min_window_s`` of decode time.

    Avoids false divergence triggers on zero-sleep localhost HTTP mock servers where
    microsecond scheduler jitter dominates ``decode_tps``.
    """
    if not samples:
        return False
    for s in samples:
        if s.t_first_tok is not None and s.t_end is not None:
            if (s.t_end - s.t_first_tok) < min_window_s:
                return False
        elif (s.total_ms - s.ttft_ms) < min_window_s * 1000.0:
            return False
    return True


def _detect_trial_divergence(
    values: list[float],
    min_ratio: float = TRIAL_WARMUP_SPIKE_RATIO,
) -> tuple[bool, float | None]:
    """Return ``(is_diverged, min/max ratio)`` when >=2 trials diverge past ``min_ratio``."""
    valid = [float(v) for v in values if isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0]
    if len(valid) < 2:
        return False, None
    max_v = max(valid)
    min_v = min(valid)
    if max_v <= 0.0:
        return False, None
    ratio = min_v / max_v
    return ratio < min_ratio, round(ratio, 3)


def _can_discard_cold_first_trial(
    values: list[float],
    min_ratio: float = TRIAL_WARMUP_SPIKE_RATIO,
) -> bool:
    """Return True only when trial 0 is a cold outlier and trials 1..N are mutually consistent."""
    if len(values) < 3:
        return False
    first = float(values[0])
    rest = [float(v) for v in values[1:]]
    if any(v <= 0.0 for v in rest):
        return False
    rest_max = max(rest)
    rest_min = min(rest)
    if rest_max <= 0.0:
        return False
    return first < min_ratio * rest_max and rest_min >= min_ratio * rest_max


def run_openai_speed_matrix(
    base_url: str,
    model_name: str,
    *,
    engine: str | None = None,
    max_concurrency: int = 16,
    concurrency_levels: tuple[int, ...] = CONCURRENCY_LEVELS,
    context_lengths: tuple[tuple[str, int], ...] = CONTEXT_LENGTHS,
    output_tokens: int = CONCURRENCY_OUTPUT_TOKENS,
    ctx_output_tokens: int | None = None,
    concurrency_prompt_tokens: int = CONCURRENCY_PROMPT_TOKENS,
    thinking_budget_tokens: int = THINKING_BUDGET_TOKENS,
    reasoning_effort: str = REASONING_EFFORT,
    ctx_enable_thinking: bool = CTX_SWEEP_ENABLE_THINKING,
    min_user_decode_tps: float | None = MIN_USER_DECODE_TPS,
    repeats: int | None = None,
    concurrency_repeats: dict[int, int] | None = None,
    ctx_repeats: dict[int, int] | None = None,
    ignore_eos: bool = False,
    warmup: bool = True,
    retry_on_warmup_spike: bool = True,
    warmup_spike_ratio: float = TRIAL_WARMUP_SPIKE_RATIO,
    retry_on_code_verify_failure: bool = True,
    diagnostics_dir: Path | None = None,
    request_fn: Callable[..., RequestTiming] = send_openai_streaming_request,
    cv_warn_threshold_pct: float = CV_WARN_THRESHOLD_PCT,
) -> dict[str, Any]:
    """Run full Option B code-workload speed matrix: ctx sweep (tg128, non-thinking) + concurrency sweep (pp2048 -> tg1024, think<=512)."""
    conc_thinking = engine != "rad"
    ctx_enable_thinking = ctx_enable_thinking and conc_thinking
    effective_ctx_output_tokens = output_tokens if ctx_output_tokens is None else ctx_output_tokens

    def _run_ctx_request(prompt_toks: int, out_toks: int, seed_offset: int, timeout_sec: float = 480.0) -> RequestTiming:
        prompt = build_code_prompt(prompt_toks, seed_offset=seed_offset)
        task_id = CODING_TASKS[abs(int(seed_offset)) % len(CODING_TASKS)][0]
        if request_fn is send_openai_streaming_request:
            return send_openai_streaming_request(
                base_url,
                model_name,
                prompt,
                out_toks,
                timeout_sec,
                prompt_toks,
                ignore_eos=ignore_eos,
                engine=engine,
                enable_thinking=ctx_enable_thinking,
                thinking_budget_tokens=thinking_budget_tokens,
                reasoning_effort=reasoning_effort,
                request_id=seed_offset,
                slot=0,
                task_id=task_id,
            )
        rt = request_fn(
            base_url,
            model_name,
            prompt,
            out_toks,
            timeout_sec,
            prompt_toks,
        )
        if rt.request_id is None:
            rt.request_id = seed_offset
        if rt.slot is None:
            rt.slot = 0
        if rt.task_id is None:
            rt.task_id = task_id
        return rt

    if warmup:
        # Stage 1: short bootstrap request to wake routing & basic decode kernels.
        if request_fn is send_openai_streaming_request:
            send_openai_streaming_request(
                base_url,
                model_name,
                build_code_prompt(256, seed_offset=999),
                16,
                120.0,
                256,
                ignore_eos=ignore_eos,
                engine=engine,
                enable_thinking=False,
                request_id=999,
            )
        else:
            request_fn(
                base_url,
                model_name,
                build_code_prompt(256, seed_offset=999),
                16,
                120.0,
                256,
            )
        # Stage 2: shape-matched ctx warmup (up to 2Ki prompt / 64 decode tokens) so cold
        # JIT/HIP compilation and mmap'd CPU PLE page faults finish before 2Ki rep 0.
        if context_lengths:
            first_ctx_tokens = context_lengths[0][1]
            warmup2_prompt_toks = min(
                WARMUP_STAGE2_MAX_PROMPT_TOKENS,
                max(128, first_ctx_tokens - effective_ctx_output_tokens - 128),
            )
            warmup2_out_toks = min(
                WARMUP_STAGE2_MAX_OUTPUT_TOKENS,
                max(16, effective_ctx_output_tokens),
            )
            _run_ctx_request(warmup2_prompt_toks, warmup2_out_toks, seed_offset=998, timeout_sec=240.0)

    ctx_sweep: dict[str, Any] = {}
    for ctx_idx, (_label, ctx_tokens) in enumerate(context_lengths):
        # Leave room for generation tokens + chat template overhead within ctx_tokens
        prompt_toks = max(128, ctx_tokens - effective_ctx_output_tokens - 128)
        samples: list[RequestTiming] = []
        cell_err: str | None = None
        if ctx_repeats is not None:
            cell_repeats = ctx_repeats.get(
                ctx_tokens,
                repeats if repeats is not None else CTX_SWEEP_REPEATS_BY_LENGTH.get(ctx_tokens, 1),
            )
        elif repeats is not None:
            cell_repeats = min(repeats, 2) if ctx_tokens >= 65536 else repeats
        else:
            cell_repeats = CTX_SWEEP_REPEATS_BY_LENGTH.get(ctx_tokens, 1)
        for rep in range(cell_repeats):
            try:
                sample = _run_ctx_request(
                    prompt_toks,
                    effective_ctx_output_tokens,
                    seed_offset=1000 + ctx_idx * 10 + rep,
                )
                samples.append(sample)
            except Exception as exc:
                cell_err = str(exc)
                break
        ctx_code_verify_retry_triggered = False
        ctx_code_verify_retry_recovered = False
        ctx_code_verify_initial_verified_count: int | None = None
        ctx_code_verify_diag_written = False
        if samples and cell_err is None:
            initial_ctx_flags = [bool(s.code_output_verified) for s in samples if s.code_output_verified is not None]
            has_ctx_code_fail = bool(initial_ctx_flags) and not all(initial_ctx_flags)
            no_ctx_server_or_eos_fault = all(
                int(s.completion_tokens) >= effective_ctx_output_tokens and float(s.decode_tps) > 0.0
                for s in samples
            )
            if has_ctx_code_fail:
                ctx_code_verify_initial_verified_count = sum(1 for f in initial_ctx_flags if f)
                attempt1_ctx_fail_records = [
                    _build_code_verify_failure_record(
                        s,
                        engine=engine,
                        sweep="ctx_sweep",
                        level=ctx_tokens,
                        rep=rep_idx,
                        attempt=1,
                    )
                    for rep_idx, s in enumerate(samples)
                    if s.code_output_verified is False
                ]
                if retry_on_code_verify_failure and no_ctx_server_or_eos_fault:
                    ctx_code_verify_retry_triggered = True
                    retry_samples: list[RequestTiming] = []
                    retry_err: str | None = None
                    for rep in range(cell_repeats):
                        try:
                            retry_samples.append(
                                _run_ctx_request(
                                    prompt_toks,
                                    effective_ctx_output_tokens,
                                    seed_offset=1000 + ctx_idx * 10 + rep + CTX_CODE_VERIFY_RETRY_SEED_SHIFT,
                                )
                            )
                        except Exception as exc:
                            retry_err = str(exc)
                            break
                    attempt2_ctx_fail_records = [
                        _build_code_verify_failure_record(
                            s,
                            engine=engine,
                            sweep="ctx_sweep",
                            level=ctx_tokens,
                            rep=rep_idx,
                            attempt=2,
                            retry_recovered=False,
                        )
                        for rep_idx, s in enumerate(retry_samples)
                        if s.code_output_verified is False
                    ]
                    retry_ctx_flags = [
                        bool(s.code_output_verified)
                        for s in retry_samples
                        if s.code_output_verified is not None
                    ]
                    retry_ctx_clean = (
                        retry_err is None
                        and len(retry_samples) == cell_repeats
                        and bool(retry_ctx_flags)
                        and all(retry_ctx_flags)
                        and all(
                            int(s.completion_tokens) >= effective_ctx_output_tokens
                            and float(s.decode_tps) > 0.0
                            for s in retry_samples
                        )
                    )
                    if retry_ctx_clean:
                        ctx_code_verify_retry_recovered = True
                        samples = retry_samples
                        for rec_f in attempt1_ctx_fail_records:
                            rec_f["retry_recovered"] = True
                        _write_code_verify_failure_diagnostics(diagnostics_dir, attempt1_ctx_fail_records)
                        ctx_code_verify_diag_written = True
                    else:
                        for rec_f in attempt1_ctx_fail_records:
                            rec_f["retry_recovered"] = False
                        _write_code_verify_failure_diagnostics(
                            diagnostics_dir, attempt1_ctx_fail_records + attempt2_ctx_fail_records
                        )
                        ctx_code_verify_diag_written = True
                        if retry_err is not None:
                            cell_err = retry_err
                        elif retry_samples:
                            samples = retry_samples
                else:
                    _write_code_verify_failure_diagnostics(diagnostics_dir, attempt1_ctx_fail_records)
                    ctx_code_verify_diag_written = True
        if samples and cell_err is None:
            tps_vals = [float(s.decode_tps) for s in samples]
            measurable = _has_measurable_decode_window(samples)
            diverged, div_ratio = (
                _detect_trial_divergence(tps_vals, warmup_spike_ratio) if measurable else (False, None)
            )
            raw_tps_vals = [round(v, 2) for v in tps_vals]
            warmup_spike_recovered = False
            dropped_cold_tps: float | None = None
            if diverged and retry_on_warmup_spike:
                try:
                    confirm_sample = _run_ctx_request(
                        prompt_toks,
                        effective_ctx_output_tokens,
                        seed_offset=1000
                        + ctx_idx * 10
                        + cell_repeats
                        + (CTX_CODE_VERIFY_RETRY_SEED_SHIFT if ctx_code_verify_retry_recovered else 0),
                    )
                    samples.append(confirm_sample)
                    tps_vals = [float(s.decode_tps) for s in samples]
                    raw_tps_vals = [round(v, 2) for v in tps_vals]
                    if _can_discard_cold_first_trial(tps_vals, warmup_spike_ratio):
                        dropped_cold_tps = round(float(samples[0].decode_tps), 2)
                        samples = samples[1:]
                        tps_vals = [float(s.decode_tps) for s in samples]
                        diverged, div_ratio = _detect_trial_divergence(tps_vals, warmup_spike_ratio)
                        warmup_spike_recovered = not diverged
                    else:
                        diverged, div_ratio = _detect_trial_divergence(tps_vals, warmup_spike_ratio)
                except Exception as exc:
                    cell_err = str(exc)
        if samples and cell_err is None:
            comp_vals = [int(s.completion_tokens) for s in samples]
            ctx_cell: dict[str, Any] = {
                "prefill_tps": round(statistics.median(s.prefill_tps for s in samples), 2),
                "decode_tps": round(statistics.median(s.decode_tps for s in samples), 2),
                "ttft_ms": round(statistics.median(s.ttft_ms for s in samples), 2),
                "repeats": len(samples),
                "completion_tokens_min": min(comp_vals),
                "completion_tokens_max": max(comp_vals),
                "trial_decode_tps": [round(float(s.decode_tps), 2) for s in samples],
            }
            ctx_cell.update(_itl_fields(samples))
            ctx_cell["cv_pct"] = compute_cv_pct(tps_vals)
            ctx_cell["cv_warn_threshold_pct"] = float(cv_warn_threshold_pct)
            ctx_cell["cv_warning"] = bool(len(samples) >= 2 and ctx_cell["cv_pct"] > float(cv_warn_threshold_pct))
            if div_ratio is not None:
                ctx_cell["trial_divergence_ratio"] = div_ratio
            if warmup_spike_recovered:
                ctx_cell["warmup_spike_recovered"] = True
                ctx_cell["warmup_spike_dropped_tps"] = dropped_cold_tps
                ctx_cell["raw_trial_decode_tps"] = raw_tps_vals
            if diverged:
                ctx_cell["warmup_spike_detected"] = True
            verified_flags = [s.code_output_verified for s in samples if s.code_output_verified is not None]
            if verified_flags:
                ctx_cell["code_output_verified"] = all(verified_flags)
                ctx_cell["code_output_verified_count"] = sum(1 for f in verified_flags if f)
                if not all(verified_flags) and diagnostics_dir is not None and not ctx_code_verify_diag_written:
                    ctx_fail_records = [
                        _build_code_verify_failure_record(
                            s,
                            engine=engine,
                            sweep="ctx_sweep",
                            level=ctx_tokens,
                            rep=rep_idx,
                            attempt=1,
                        )
                        for rep_idx, s in enumerate(samples)
                        if s.code_output_verified is False
                    ]
                    _write_code_verify_failure_diagnostics(diagnostics_dir, ctx_fail_records)
            if ctx_code_verify_retry_triggered:
                ctx_cell["code_verify_retry_triggered"] = True
                ctx_cell["code_verify_retry_recovered"] = bool(ctx_code_verify_retry_recovered)
                if ctx_code_verify_initial_verified_count is not None:
                    ctx_cell["code_verify_initial_verified_count"] = int(ctx_code_verify_initial_verified_count)
            ctx_sweep[str(ctx_tokens)] = ctx_cell
        else:
            ctx_sweep[str(ctx_tokens)] = {
                "prefill_tps": None,
                "decode_tps": None,
                "ttft_ms": None,
                "na_reason": cell_err or "failed",
            }

    concurrency_sweep: dict[str, Any] = {}
    early_stop_trigger: tuple[int, float] | None = None
    for c_idx, conc in enumerate(sorted(concurrency_levels)):
        if early_stop_trigger is not None:
            trig_c, trig_user = early_stop_trigger
            assert min_user_decode_tps is not None
            concurrency_sweep[str(conc)] = make_skipped_concurrency_cell(
                trig_c,
                trig_user,
                min_user_decode_tps,
            )
            continue
        if conc > max_concurrency:
            concurrency_sweep[str(conc)] = {
                "agg_decode_tps": None,
                "user_decode_tps": None,
                "ttft_p50_ms": None,
                "na_reason": f"unsupported (max_concurrency={max_concurrency})",
            }
            continue
        if concurrency_repeats is not None:
            conc_reps = concurrency_repeats.get(
                conc,
                repeats if repeats is not None else CONCURRENCY_REPEATS_BY_LEVEL.get(conc, 1),
            )
        elif repeats is not None:
            conc_reps = repeats
        else:
            conc_reps = CONCURRENCY_REPEATS_BY_LEVEL.get(conc, 1)
        trial_results: list[dict[str, Any]] = []
        cell_err = None
        attempt1_fail_records: list[dict[str, Any]] = []
        for rep in range(conc_reps):
            try:
                rep_failures: list[RequestTiming] = []
                trial_results.append(
                    run_concurrency_trial(
                        base_url,
                        model_name,
                        concurrency=conc,
                        prompt_tokens=concurrency_prompt_tokens,
                        output_tokens=output_tokens,
                        trial_seed=2000 + c_idx * 10 + rep,
                        request_fn=request_fn,
                        ignore_eos=ignore_eos,
                        engine=engine,
                        enable_thinking=conc_thinking,
                        thinking_budget_tokens=thinking_budget_tokens,
                        reasoning_effort=reasoning_effort,
                        failure_sink=rep_failures,
                    )
                )
                for failed_rt in rep_failures:
                    attempt1_fail_records.append(
                        _build_code_verify_failure_record(
                            failed_rt,
                            engine=engine,
                            sweep="concurrency_sweep",
                            level=conc,
                            rep=rep,
                            attempt=1,
                        )
                    )
            except Exception as exc:
                cell_err = str(exc)
                break

        code_verify_retry_triggered = False
        code_verify_retry_recovered = False
        code_verify_initial_verified_count: int | None = None
        if trial_results and cell_err is None:
            initial_code_flags = [
                bool(r["code_output_verified"]) for r in trial_results if "code_output_verified" in r
            ]
            has_code_verify_fail = bool(initial_code_flags) and not all(initial_code_flags)
            no_server_or_eos_fault = all(
                int(r.get("early_eos_count", 0)) == 0 and float(r.get("agg_decode_tps") or 0.0) > 0.0
                for r in trial_results
            )
            if has_code_verify_fail:
                code_verify_initial_verified_count = sum(
                    int(r.get("code_output_verified_count", 0)) for r in trial_results
                )
                if retry_on_code_verify_failure and no_server_or_eos_fault:
                    code_verify_retry_triggered = True
                    retry_trials: list[dict[str, Any]] = []
                    retry_err: str | None = None
                    attempt2_fail_records: list[dict[str, Any]] = []
                    for rep in range(conc_reps):
                        try:
                            rep_failures = []
                            retry_trials.append(
                                run_concurrency_trial(
                                    base_url,
                                    model_name,
                                    concurrency=conc,
                                    prompt_tokens=concurrency_prompt_tokens,
                                    output_tokens=output_tokens,
                                    trial_seed=2000 + c_idx * 10 + rep + CONC_CODE_VERIFY_RETRY_SEED_SHIFT,
                                    request_fn=request_fn,
                                    ignore_eos=ignore_eos,
                                    engine=engine,
                                    enable_thinking=conc_thinking,
                                    thinking_budget_tokens=thinking_budget_tokens,
                                    reasoning_effort=reasoning_effort,
                                    failure_sink=rep_failures,
                                )
                            )
                            for failed_rt in rep_failures:
                                attempt2_fail_records.append(
                                    _build_code_verify_failure_record(
                                        failed_rt,
                                        engine=engine,
                                        sweep="concurrency_sweep",
                                        level=conc,
                                        rep=rep,
                                        attempt=2,
                                        retry_recovered=False,
                                    )
                                )
                        except Exception as exc:
                            retry_err = str(exc)
                            break
                    retry_code_flags = [
                        bool(r["code_output_verified"]) for r in retry_trials if "code_output_verified" in r
                    ]
                    retry_clean = (
                        retry_err is None
                        and len(retry_trials) == conc_reps
                        and bool(retry_code_flags)
                        and all(retry_code_flags)
                        and all(int(r.get("early_eos_count", 0)) == 0 for r in retry_trials)
                    )
                    if retry_clean:
                        code_verify_retry_recovered = True
                        trial_results = retry_trials
                        for rec_f in attempt1_fail_records:
                            rec_f["retry_recovered"] = True
                        _write_code_verify_failure_diagnostics(diagnostics_dir, attempt1_fail_records)
                    else:
                        for rec_f in attempt1_fail_records:
                            rec_f["retry_recovered"] = False
                        _write_code_verify_failure_diagnostics(
                            diagnostics_dir, attempt1_fail_records + attempt2_fail_records
                        )
                        if retry_err is not None:
                            cell_err = retry_err
                        elif retry_trials:
                            trial_results = retry_trials
                else:
                    _write_code_verify_failure_diagnostics(diagnostics_dir, attempt1_fail_records)
        if trial_results and cell_err is None:
            conc_tps_vals = [float(r["agg_decode_tps"]) for r in trial_results]
            conc_measurable = all(float(r.get("active_decode_window_s") or 0.0) >= 0.005 for r in trial_results)
            conc_diverged, conc_div_ratio = (
                _detect_trial_divergence(conc_tps_vals, warmup_spike_ratio) if conc_measurable else (False, None)
            )
            conc_raw_tps_vals = [round(v, 2) for v in conc_tps_vals]
            conc_spike_recovered = False
            conc_dropped_cold_tps: float | None = None
            if conc_diverged and retry_on_warmup_spike:
                try:
                    confirm_trial = run_concurrency_trial(
                        base_url,
                        model_name,
                        concurrency=conc,
                        prompt_tokens=concurrency_prompt_tokens,
                        output_tokens=output_tokens,
                        trial_seed=2000 + c_idx * 10 + conc_reps,
                        request_fn=request_fn,
                        ignore_eos=ignore_eos,
                        engine=engine,
                        enable_thinking=conc_thinking,
                        thinking_budget_tokens=thinking_budget_tokens,
                        reasoning_effort=reasoning_effort,
                    )
                    trial_results.append(confirm_trial)
                    conc_tps_vals = [float(r["agg_decode_tps"]) for r in trial_results]
                    conc_raw_tps_vals = [round(v, 2) for v in conc_tps_vals]
                    if _can_discard_cold_first_trial(conc_tps_vals, warmup_spike_ratio):
                        conc_dropped_cold_tps = round(float(trial_results[0]["agg_decode_tps"]), 2)
                        trial_results = trial_results[1:]
                        conc_tps_vals = [float(r["agg_decode_tps"]) for r in trial_results]
                        conc_diverged, conc_div_ratio = _detect_trial_divergence(conc_tps_vals, warmup_spike_ratio)
                        conc_spike_recovered = not conc_diverged
                    else:
                        conc_diverged, conc_div_ratio = _detect_trial_divergence(conc_tps_vals, warmup_spike_ratio)
                except Exception as exc:
                    cell_err = str(exc)
        if trial_results and cell_err is None:
            med_agg = round(statistics.median(r["agg_decode_tps"] for r in trial_results), 2)
            med_user = round(med_agg / conc, 2)
            med_effective_par = round(statistics.median(r["effective_parallelism"] for r in trial_results), 3)
            serial_votes = sum(1 for r in trial_results if r.get("serial_queue_detected"))
            comp_min = min(int(r["completion_tokens_min"]) for r in trial_results)
            comp_max = max(int(r["completion_tokens_max"]) for r in trial_results)
            early_eos_total = sum(int(r.get("early_eos_count", 0)) for r in trial_results)
            cell_out: dict[str, Any] = {
                "agg_decode_tps": med_agg,
                "user_decode_tps": med_user,
                "in_flight_user_decode_tps": round(
                    statistics.median(r["in_flight_user_decode_tps"] for r in trial_results), 2
                ),
                "wall_tps": round(statistics.median(r["wall_tps"] for r in trial_results), 2),
                "mean_e2e_tps": round(statistics.median(r["mean_e2e_tps"] for r in trial_results), 2),
                "effective_parallelism": med_effective_par,
                "serial_queue_detected": bool(conc > 1 and serial_votes * 2 >= len(trial_results)),
                "ttft_p50_ms": round(statistics.median(r["ttft_p50_ms"] for r in trial_results), 2),
                "ttft_p95_ms": round(statistics.median(r["ttft_p95_ms"] for r in trial_results), 2),
                "prefill_tps": round(statistics.median(r["prefill_tps"] for r in trial_results), 2),
                "repeats": len(trial_results),
                "trial_agg_decode_tps": [round(float(r["agg_decode_tps"]), 2) for r in trial_results],
                "prompt_tokens_mean": round(statistics.median(r["prompt_tokens_mean"] for r in trial_results), 2),
                "completion_tokens_min": comp_min,
                "completion_tokens_max": comp_max,
                "early_eos_count": early_eos_total,
                "all_reached_output_tokens": early_eos_total == 0,
            }
            for field in (
                "itl_p50_ms", "itl_p95_ms", "itl_p99_ms",
                "update_gap_p50_ms", "update_gap_p95_ms", "update_gap_p99_ms",
                "mean_accept", "mean_accept_length_tau", "wall_s",
            ):
                values = [float(r[field]) for r in trial_results if r.get(field) is not None]
                if values:
                    cell_out[field] = round(statistics.median(values), 3)
            cell_out["itl_1to1"] = all(bool(r.get("itl_1to1")) for r in trial_results)
            cell_out["itl_samples"] = sum(int(r.get("itl_samples", 0)) for r in trial_results)
            cell_out["cv_pct"] = compute_cv_pct(conc_tps_vals)
            cell_out["cv_warn_threshold_pct"] = float(cv_warn_threshold_pct)
            cell_out["cv_warning"] = bool(
                len(trial_results) >= 2 and cell_out["cv_pct"] > float(cv_warn_threshold_pct)
            )
            cell_out["trial_wall_s"] = [round(float(r["wall_s"]), 4) for r in trial_results if r.get("wall_s") is not None]
            if conc_div_ratio is not None:
                cell_out["trial_divergence_ratio"] = conc_div_ratio
            if conc_spike_recovered:
                cell_out["warmup_spike_recovered"] = True
                cell_out["warmup_spike_dropped_tps"] = conc_dropped_cold_tps
                cell_out["raw_trial_agg_decode_tps"] = conc_raw_tps_vals
            if conc_diverged:
                cell_out["warmup_spike_detected"] = True
            if any("reasoning_tokens_est_mean" in r for r in trial_results):
                cell_out["reasoning_tokens_est_mean"] = round(
                    statistics.median(r["reasoning_tokens_est_mean"] for r in trial_results if "reasoning_tokens_est_mean" in r),
                    2,
                )
            if any("content_chars_min" in r for r in trial_results):
                cell_out["content_chars_min"] = min(
                    int(r["content_chars_min"]) for r in trial_results if "content_chars_min" in r
                )
            if any("content_chars_mean" in r for r in trial_results):
                cell_out["content_chars_mean"] = round(
                    statistics.median(r["content_chars_mean"] for r in trial_results if "content_chars_mean" in r),
                    2,
                )
            r_tps_vals = [float(r["reasoning_tps"]) for r in trial_results if r.get("reasoning_tps") is not None]
            if r_tps_vals:
                cell_out["reasoning_tps"] = round(statistics.median(r_tps_vals), 2)
            c_tps_vals = [float(r["content_tps"]) for r in trial_results if r.get("content_tps") is not None]
            if c_tps_vals:
                cell_out["content_tps"] = round(statistics.median(c_tps_vals), 2)
            code_flags = [bool(r["code_output_verified"]) for r in trial_results if "code_output_verified" in r]
            if code_flags:
                cell_out["code_output_verified"] = all(code_flags)
                cell_out["code_output_verified_count"] = sum(
                    int(r.get("code_output_verified_count", 0)) for r in trial_results
                )
            if code_verify_retry_triggered:
                cell_out["code_verify_retry_triggered"] = True
                cell_out["code_verify_retry_recovered"] = bool(code_verify_retry_recovered)
                if code_verify_initial_verified_count is not None:
                    cell_out["code_verify_initial_verified_count"] = int(code_verify_initial_verified_count)
            concurrency_sweep[str(conc)] = cell_out
            if should_stop_concurrency_sweep(med_user, min_user_decode_tps):
                early_stop_trigger = (conc, med_user)
        else:
            concurrency_sweep[str(conc)] = {
                "agg_decode_tps": None,
                "user_decode_tps": None,
                "ttft_p50_ms": None,
                "na_reason": cell_err or "failed",
            }

    return {
        "workload": "code",
        "protocol": f"pp{concurrency_prompt_tokens}->tg{output_tokens}",
        "output_tokens": output_tokens,
        "ctx_output_tokens": effective_ctx_output_tokens,
        "concurrency_prompt_tokens": concurrency_prompt_tokens,
        "concurrency_sweep_enable_thinking": conc_thinking,
        "thinking_budget_tokens": thinking_budget_tokens if conc_thinking else None,
        "reasoning_effort": reasoning_effort if conc_thinking else None,
        "ctx_sweep_enable_thinking": bool(ctx_enable_thinking),
        "sampling_mode": SAMPLING_MODE,
        "sampling_params": {
            "thinking": dict(SAMPLING_PARAMS_THINKING),
            "non_thinking": dict(SAMPLING_PARAMS_NON_THINKING),
        },
        "min_user_decode_tps": min_user_decode_tps,
        "ignore_eos": bool(ignore_eos),
        "cv_warn_threshold_pct": float(cv_warn_threshold_pct),
        "ctx_sweep": ctx_sweep,
        "concurrency_sweep": concurrency_sweep,
    }


def wait_for_http_ready(
    url: str,
    timeout_sec: int = 180,
    poll_interval_sec: float = 1.0,
    proc: Any = None,
) -> bool:
    """Poll an HTTP readiness endpoint until HTTP 200 is returned, proc exits, or timeout expires."""
    deadline = time.monotonic() + timeout_sec
    while time.monotonic() < deadline:
        if proc is not None and proc.poll() is not None:
            return False
        try:
            with urllib.request.urlopen(url, timeout=5.0) as resp:
                if 200 <= resp.status < 300:
                    return True
        except (urllib.error.URLError, TimeoutError, OSError):
            pass
        time.sleep(poll_interval_sec)
    return False
