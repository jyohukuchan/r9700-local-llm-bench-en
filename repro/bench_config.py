"""Portable, host-independent protocol constants and engine metadata for the R9700 benchmark kit."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from .cutoff import DEFAULT_MIN_USER_DECODE_TPS

# Official BF16 reference model and corpus verification constants
BF16_REF_MODEL_ID = "Qwen/Qwen4-35B-A3B"
BF16_REF_REVISION = "849378c8db0d4537b7c6731738147378729d8920"
BF16_REF_VOCAB_SIZE = 248320
CASES_EXPECTED_SHA256 = "b2bc9f51fac0c513dddce42ffcaebc501cee4fa4e820420b19ec2d61df171827"

# Benchmark matrix constants (Option B: think<=512 + code>=512 on pp2048->tg1024;
# ctx_sweep uses enable_thinking=False at tg=128 for pure code prefill/decode scaling).
CONCURRENCY_LEVELS = (1, 2, 4, 8, 16)
CONCURRENCY_PROMPT_TOKENS = 2048
CONCURRENCY_OUTPUT_TOKENS = 1024
THINKING_BUDGET_TOKENS = 512
REASONING_EFFORT = "high"
MIN_USER_DECODE_TPS = DEFAULT_MIN_USER_DECODE_TPS
CTX_SWEEP_OUTPUT_TOKENS = 128
CTX_SWEEP_ENABLE_THINKING = False
# Official HuggingFace Qwen/Qwen4-35B-A3B recommended sampling settings
# (effective from the 2026-12-17 benchmark cycle; 2026-12-16 and earlier used greedy temperature=0.0).
SAMPLING_MODE = "hf_recommended"
SAMPLING_POLICY_EFFECTIVE_DATE = "2026-12-17"
SAMPLING_PARAMS_THINKING: dict[str, int | float] = {
    "temperature": 1.0,
    "top_p": 0.95,
    "top_k": 20,
    "min_p": 0.0,
    "presence_penalty": 0.0,
    "repetition_penalty": 1.0,
}
SAMPLING_PARAMS_NON_THINKING: dict[str, int | float] = {
    "temperature": 0.7,
    "top_p": 0.80,
    "top_k": 20,
    "min_p": 0.0,
    "presence_penalty": 1.5,
    "repetition_penalty": 1.0,
}
SAMPLING_PARAMS: dict[str, dict[str, int | float]] = {
    "thinking": dict(SAMPLING_PARAMS_THINKING),
    "non_thinking": dict(SAMPLING_PARAMS_NON_THINKING),
}
STRATA_CONVERSATION_CACHE_MIB = 4096
TRIAL_WARMUP_SPIKE_RATIO = 0.50
WARMUP_STAGE2_MAX_PROMPT_TOKENS = 2048
WARMUP_STAGE2_MAX_OUTPUT_TOKENS = 64
CONCURRENCY_REPEATS_BY_LEVEL: dict[int, int] = {
    1: 2,
    2: 2,
    4: 1,
    8: 1,
    16: 1,
}
CTX_SWEEP_REPEATS_BY_LENGTH: dict[int, int] = {
    2048: 2,
    16384: 2,
    131072: 1,
}
CONTEXT_LENGTHS: tuple[tuple[str, int], ...] = (
    ("2Ki", 2048),
    ("16Ki", 16384),
    ("128Ki", 131072),
)
CORE6_CASE_IDS = (
    "en_prose_129",
    "ja_prose_129",
    "zh_tech_257",
    "sql_code_1025",
    "arithmetic_65",
    "structured_257",
)
LONG8K_CASE_IDS = (
    "rust_code_257",
    "python_code_513",
)
ALL_CASE_IDS = CORE6_CASE_IDS + LONG8K_CASE_IDS

ENGINE_ORDER = (
    "shelf",
    "llama.cpp",
    "radiance",
    "strata_balanced",
    "strata_gsq_rco",
    "yasakani",
    "hipfire",
    "tensorfold",
    "rad",
)

# Default loopback ports used when running engines locally
ENGINE_PORTS: dict[str, int] = {
    "shelf": 18195,
    "llama.cpp": 18191,
    "radiance": 18192,
    "strata_balanced": 18193,
    "strata_gsq_rco": 18197,
    "yasakani": 18194,
    "hipfire": 18196,
    "tensorfold": 18198,
    "rad": 18199,
}


@dataclass(frozen=True)
class EngineSpec:
    name: str
    repo_url: str
    commit_sha: str
    quant_format: str
    hf_repo: str
    speculative_mode: str
    logits_extraction_method: str
    supports_concurrency: bool
    max_concurrency: int
    default_kv_dtype: str
    uncompressed_kv_dtype: str
    kv_sweep_dtypes: tuple[str, ...]
    kv_bytes_per_token: dict[str, float | None] = field(default_factory=dict)
    uncompressed_kv_bits: int = 16
    ple_baseline_format: str = ""
    ple_sweep_formats: tuple[str, ...] = ()
    supports_ignore_eos: bool = False
    hf_revision: str | None = None


# K/V payload and inline scales only. Qwen4-35B-A3B stores 10 x 2 heads x 256 elements
# for each of K and V (10,240 primary K/V elements per token).
ENGINE_SPECS: dict[str, EngineSpec] = {
    "shelf": EngineSpec(
        name="shelf",
        repo_url="https://github.com/kusuriya-labs/shelf",
        commit_sha="158af78ec9868efcc27dfa1db8508ce2464b5574",
        quant_format="EXL3-INT8 4bpw",
        hf_repo="kusuriya-labs/Qwen4-35B-A3B-EXL3-INT8",
        hf_revision="4bpw",
        speculative_mode="mtp-default",
        logits_extraction_method="native_fp32",
        supports_concurrency=True,
        max_concurrency=16,
        default_kv_dtype="rotg4:k4v4",
        uncompressed_kv_dtype="bf16",
        kv_sweep_dtypes=("bf16", "fp8", "rotg4:k5v4", "rotg4:k4v4"),
        kv_bytes_per_token={"bf16": 20480.0, "fp8": 10400.0, "rotg4:k5v4": 6080.0, "rotg4:k4v4": 5440.0},
        ple_baseline_format="ngram4",
        ple_sweep_formats=("ngram4",),
        supports_ignore_eos=True,
    ),
    "llama.cpp": EngineSpec(
        name="llama.cpp",
        repo_url="https://github.com/ggml-org/llama.cpp",
        commit_sha="4f96610ea3b7f35e27e16664dd5f3ece21cde843",
        quant_format="UD-Q4_K_XL",
        hf_repo="unsloth/Qwen4-35B-A3B-GGUF",
        speculative_mode="mtp-2",
        logits_extraction_method="native_fp32",
        supports_concurrency=True,
        max_concurrency=16,
        default_kv_dtype="q8_0",
        uncompressed_kv_dtype="f16",
        kv_sweep_dtypes=("f16", "q8_0", "q4_0", "iq4_nl"),
        kv_bytes_per_token={"f16": 20480.0, "q8_0": 10880.0, "q4_0": 5760.0, "iq4_nl": 5760.0},
        ple_baseline_format="bf16",
        ple_sweep_formats=("bf16", "q8_0", "q5_1", "iq4_nl"),
        supports_ignore_eos=True,
    ),
    "radiance": EngineSpec(
        name="radiance",
        repo_url="https://codeberg.org/StillDeadcode/radiance",
        commit_sha="9daa52a91e309dd98982d2e9cb3209eae2bbc734",
        quant_format="IQ4R-V4",
        hf_repo="davetha/Qwen4-35B-A3B-Radiance-IQ4R-V4",
        speculative_mode="mtp-auto",
        logits_extraction_method="radiance_kld_ref",
        supports_concurrency=True,
        max_concurrency=16,
        default_kv_dtype="i8",
        uncompressed_kv_dtype="bf16",
        kv_sweep_dtypes=("bf16", "i8", "i6r", "i4r"),
        kv_bytes_per_token={"bf16": 20480.0, "i8": 10320.0, "i6r": 7760.0, "i4r": 5200.0},
        ple_baseline_format="fp8_e4m3",
        ple_sweep_formats=("fp8_e4m3",),
        supports_ignore_eos=True,
    ),
    "strata_balanced": EngineSpec(
        name="strata_balanced",
        repo_url="https://github.com/Niko1221/Strata",
        commit_sha="209be8e612f987e3f1ccb76f74e2dd16368106eb",
        quant_format="Balanced.strata",
        hf_repo="strata-engine/Qwen4-35B-A3B-Strata",
        speculative_mode="mtp-2",
        logits_extraction_method="native_fp32",
        supports_concurrency=True,
        max_concurrency=16,
        default_kv_dtype="int8",
        uncompressed_kv_dtype="fp16",
        kv_sweep_dtypes=("fp16", "int8", "k8v4", "q4_0"),
        kv_bytes_per_token={"fp16": 20480.0, "int8": 10560.0, "k8v4": 8160.0, "q4_0": 5760.0},
        ple_baseline_format="q8_0",
        ple_sweep_formats=("q8_0", "q4"),
        supports_ignore_eos=False,
    ),
    "strata_gsq_rco": EngineSpec(
        name="strata_gsq_rco",
        repo_url="https://github.com/Niko1221/Strata",
        commit_sha="209be8e612f987e3f1ccb76f74e2dd16368106eb",
        quant_format="GSQ-RCO IQ3_S",
        hf_repo="ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF",
        speculative_mode="lookup-spec2",
        logits_extraction_method="native_fp32",
        supports_concurrency=True,
        max_concurrency=8,
        default_kv_dtype="int8",
        uncompressed_kv_dtype="fp16",
        kv_sweep_dtypes=("fp16", "int8", "fp8", "k8v4", "q4_0"),
        kv_bytes_per_token={"fp16": 20480.0, "int8": 10560.0, "fp8": 10560.0, "k8v4": 8160.0, "q4_0": 5760.0},
        ple_baseline_format="bf16",
        ple_sweep_formats=("bf16",),
        supports_ignore_eos=False,
    ),
    "yasakani": EngineSpec(
        name="yasakani",
        repo_url="https://github.com/yasakani-dev/yasakani",
        commit_sha="90707b7f29dc4d3e4fb4fd4d0c91b9d8ec5c58bf",
        quant_format="max-quality-32gb-v2.yskn",
        hf_repo="yasakani-dev/Qwen4-35B-A3B-YASAKANI",
        speculative_mode="DFlash2",
        logits_extraction_method="ctypes_abi",
        supports_concurrency=False,
        max_concurrency=1,
        default_kv_dtype="rotg4",
        uncompressed_kv_dtype="bf16",
        kv_sweep_dtypes=("bf16", "rotg4"),
        kv_bytes_per_token={"bf16": 20480.0, "rotg4": 5440.0},
        ple_baseline_format="ple8",
        ple_sweep_formats=("ple8", "ple4"),
        supports_ignore_eos=False,
    ),
    "hipfire": EngineSpec(
        name="hipfire",
        repo_url="https://github.com/warpfront/hipfire",
        commit_sha="06afc270d76dce54add9959f2b2061f4a51e614a",
        quant_format="MQ4-XTS-RTN-SYM",
        hf_repo="hipfire-models/qwen4-35b-a3b",
        speculative_mode="mtp-auto",
        logits_extraction_method="native_fp32",
        supports_concurrency=True,
        max_concurrency=8,
        default_kv_dtype="fp8",
        uncompressed_kv_dtype="bf16",
        kv_sweep_dtypes=("bf16", "fp8", "q8"),
        kv_bytes_per_token={"bf16": 40960.0, "fp8": 10320.0, "q8": 10880.0},
        uncompressed_kv_bits=32,
        ple_baseline_format="q8",
        ple_sweep_formats=("q8",),
        supports_ignore_eos=False,
    ),
    "tensorfold": EngineSpec(
        name="tensorfold",
        repo_url="https://github.com/ashhart/TensorFold",
        commit_sha="0037d8f394d305d166925b93281a12d14f0d0d53",
        quant_format="TFQ v6 (4.05bpw)",
        hf_repo="TensorFold/Qwen4-35B-A3B-TFQ-4.05",
        speculative_mode="DFlash2",
        logits_extraction_method="native_fp32",
        supports_concurrency=True,
        max_concurrency=16,
        default_kv_dtype="bf16",
        uncompressed_kv_dtype="bf16",
        kv_sweep_dtypes=("bf16",),
        kv_bytes_per_token={"bf16": 20480.0},
        ple_baseline_format="fp8",
        ple_sweep_formats=("fp8",),
        supports_ignore_eos=True,
    ),
    "rad": EngineSpec(
        name="rad",
        repo_url="https://github.com/metaspartan/RAD",
        commit_sha="cdcd41ee3b0ce550c263ec07daabe88e177f4413",
        quant_format="EXL3-INT8 4bpw",
        hf_repo="kusuriya-labs/Qwen4-35B-A3B-EXL3-INT8",
        hf_revision="4bpw",
        speculative_mode="DFlash2",
        logits_extraction_method="native_fp32",
        supports_concurrency=True,
        max_concurrency=16,
        default_kv_dtype="tq4",
        uncompressed_kv_dtype="f16",
        kv_sweep_dtypes=("f16", "tq4", "tq3"),
        kv_bytes_per_token={"f16": 20480.0, "tq4": 5920.0, "tq3": 4640.0},
        ple_baseline_format="ngram4",
        ple_sweep_formats=("ngram4",),
        supports_ignore_eos=True,
    ),
}


def compute_kv_effective_bpw(
    engine: str,
    kv_dtype: str,
    kv_bytes_per_token: float | None = None,
) -> tuple[float | None, float | None]:
    """Return ``(kv_bytes_per_token, kv_effective_bpw)`` relative to the uncompressed KV baseline."""
    spec = ENGINE_SPECS.get(engine)
    canonical_bytes: float | None = None
    uncompressed_bytes: float | None = None
    if spec is not None:
        canonical_bytes = spec.kv_bytes_per_token.get(kv_dtype)
        uncompressed_bytes = spec.kv_bytes_per_token.get(spec.uncompressed_kv_dtype)

    bytes_val = canonical_bytes if canonical_bytes is not None else kv_bytes_per_token
    if bytes_val is not None:
        bytes_val = round(float(bytes_val), 1)

    if spec is not None and kv_dtype == spec.uncompressed_kv_dtype:
        return bytes_val, float(spec.uncompressed_kv_bits)
    if bytes_val is not None and uncompressed_bytes and uncompressed_bytes > 0:
        return bytes_val, round(spec.uncompressed_kv_bits * bytes_val / float(uncompressed_bytes), 2)
    return bytes_val, None


def to_json_safe(obj: Any) -> Any:
    if isinstance(obj, Path):
        return str(obj)
    if isinstance(obj, dict):
        return {str(k): to_json_safe(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [to_json_safe(v) for v in obj]
    return obj
