"""Unified FP64 Full-Vocab KLD and Top-1 evaluator against official BF16 reference logits.

Strictly computes KL(softmax(ref) || softmax(cand)) in FP64 and Top-1 agreement.
By benchmark specification, PPL metrics are intentionally excluded.
"""

from __future__ import annotations

import hashlib
import json
import struct
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterator

import numpy as np
import torch
from safetensors import safe_open

from .bench_config import CORE6_CASE_IDS, LONG8K_CASE_IDS


@dataclass
class CaseKLDMetrics:
    case_id: str
    positions: int
    stride: int
    kld_mean: float
    kld_median: float
    kld_p95: float
    kld_p99: float
    kld_max: float
    top1_agree: float
    max_abs_delta: float
    kld_values: np.ndarray
    top1_values: np.ndarray


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(4 * 1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def load_bf16_reference_meta(bf16_dir: Path) -> tuple[dict[str, Any], dict[str, Any]]:
    cases_path = bf16_dir / "cases.json"
    manifest_path = bf16_dir / "manifest.json"
    cases_doc = json.loads(cases_path.read_text(encoding="utf-8"))
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("cases_sha256"):
        actual = sha256_file(cases_path)
        if actual != manifest["cases_sha256"]:
            raise ValueError(f"cases.json SHA256 mismatch: {actual} != {manifest['cases_sha256']}")
    return cases_doc, manifest


def compute_batch_kld_top1(
    ref_logits: np.ndarray | torch.Tensor,
    cand_logits: np.ndarray | torch.Tensor,
) -> tuple[np.ndarray, np.ndarray, float]:
    """Compute per-position FP64 KL(P_ref || Q_cand) in nats, Top-1 match (0/1), and max abs delta."""
    p = torch.as_tensor(ref_logits, dtype=torch.float64)
    if isinstance(cand_logits, np.ndarray) and not cand_logits.flags.writeable:
        cand_logits = np.array(cand_logits, copy=True)
    q = torch.as_tensor(cand_logits, dtype=torch.float64)
    if p.ndim != 2 or q.ndim != 2 or p.shape != q.shape:
        raise ValueError(f"Shape mismatch: ref={tuple(p.shape)} vs cand={tuple(q.shape)}")
    if not bool(torch.isfinite(p).all()) or not bool(torch.isfinite(q).all()):
        raise ValueError("Non-finite logits encountered during KLD calculation")

    max_abs = float(torch.max(torch.abs(p - q)).item())
    top1 = (torch.argmax(p, dim=1) == torch.argmax(q, dim=1)).to(torch.int64).cpu().numpy()

    log_p = torch.log_softmax(p, dim=1)
    log_q = torch.log_softmax(q, dim=1)
    kl = torch.sum(torch.exp(log_p) * (log_p - log_q), dim=1).cpu().numpy()
    if np.any(kl < -1e-9) or not np.isfinite(kl).all():
        raise ValueError(f"Invalid KLD values computed (min={float(np.min(kl))})")
    kl = np.maximum(0.0, kl)
    return kl, top1, max_abs


def iter_psqual_chunks(path: Path, expected_rows: int, expected_vocab: int, chunk_rows: int = 64) -> Iterator[tuple[np.ndarray, np.ndarray]]:
    """Read shelf-bench quality .psqual dump in chunks, yielding (row_indices, fp32_logits)."""
    with path.open("rb") as f:
        header = f.read(32)
        if len(header) != 32:
            raise ValueError(f"Truncated PSQUAL header in {path}")
        magic, ver, width, rows, _kv, first = struct.unpack("<8sIIQII", header)
        if magic != b"PSQUAL01" or ver != 1 or width != expected_vocab or rows != expected_rows or first != 1:
            raise ValueError(
                f"Invalid PSQUAL header in {path}: magic={magic!r} ver={ver} width={width} rows={rows} first={first}"
            )
        row_dtype = np.dtype([("target", "<i4"), ("pos", "<u4"), ("logits", "<f4", (width,))])
        for start in range(0, rows, chunk_rows):
            count = min(chunk_rows, rows - start)
            buf = np.frombuffer(f.read(count * row_dtype.itemsize), dtype=row_dtype)
            if len(buf) != count:
                raise ValueError(f"Truncated PSQUAL body in {path} at row {start}")
            indices = np.arange(start, start + count, dtype=np.int64)
            yield indices, np.ascontiguousarray(buf["logits"])


def iter_raw_f32_chunks(
    path: Path,
    vocab_size: int,
    row_indices: np.ndarray | None = None,
    chunk_rows: int = 64,
) -> Iterator[tuple[np.ndarray, np.ndarray]]:
    """Read row-major raw float32 [n_rows, vocab_size] binary file in chunks."""
    file_size = path.stat().st_size
    row_bytes = vocab_size * 4
    if file_size % row_bytes != 0:
        raise ValueError(f"Raw f32 file size {file_size} is not a multiple of vocab*4 ({row_bytes}): {path}")
    n_rows = file_size // row_bytes
    if row_indices is None:
        row_indices = np.arange(n_rows, dtype=np.int64)
    elif len(row_indices) != n_rows:
        raise ValueError(f"Row index count {len(row_indices)} != file rows {n_rows} in {path}")

    with path.open("rb") as f:
        for start in range(0, n_rows, chunk_rows):
            count = min(chunk_rows, n_rows - start)
            arr = np.frombuffer(f.read(count * row_bytes), dtype="<f4").reshape(count, vocab_size)
            yield row_indices[start : start + count], arr


def read_strata_dump_header(path: Path) -> tuple[int, int]:
    """Read Strata --dump-logits header: int32[2] = {n_vocab, n_rows}."""
    with path.open("rb") as f:
        raw = f.read(8)
        if len(raw) != 8:
            raise ValueError(f"Truncated Strata dump header in {path}")
        n_vocab, n_rows = struct.unpack("<ii", raw)
    if n_vocab <= 0 or n_rows <= 0:
        raise ValueError(f"Invalid Strata dump header n_vocab={n_vocab} n_rows={n_rows} in {path}")
    return n_vocab, n_rows


def iter_strata_dump_chunks(
    path: Path,
    expected_vocab: int,
    total_prompt_tokens: int,
    stride: int = 1,
    chunk_rows: int = 64,
) -> Iterator[tuple[np.ndarray, np.ndarray]]:
    """Read Strata --dump-logits FP32 binary file in chunks."""
    n_vocab, n_rows = read_strata_dump_header(path)
    if n_vocab != expected_vocab:
        raise ValueError(f"Strata vocab mismatch: {n_vocab} != {expected_vocab}")
    expected_indices = np.arange(0, total_prompt_tokens, stride, dtype=np.int64)[:n_rows]
    if len(expected_indices) != n_rows:
        raise ValueError(
            f"Strata row count {n_rows} incompatible with prompt_tokens={total_prompt_tokens}, stride={stride}"
        )
    row_bytes = n_vocab * 4
    expected_size = 8 + n_rows * row_bytes
    actual_size = path.stat().st_size
    if actual_size != expected_size:
        raise ValueError(f"Strata dump size mismatch: {actual_size} != {expected_size}")

    with path.open("rb") as f:
        f.seek(8)
        for start in range(0, n_rows, chunk_rows):
            count = min(chunk_rows, n_rows - start)
            arr = np.frombuffer(f.read(count * row_bytes), dtype="<f4").reshape(count, n_vocab)
            yield expected_indices[start : start + count], arr


def evaluate_case_stream(
    case_id: str,
    ref_slice: Any,
    chunk_iter: Iterator[tuple[np.ndarray, np.ndarray]],
    stride: int = 1,
) -> CaseKLDMetrics:
    kls: list[np.ndarray] = []
    tops: list[np.ndarray] = []
    max_abs = 0.0
    for indices, cand_chunk in chunk_iter:
        # Read corresponding reference rows (contiguous slice when possible)
        if len(indices) == 0:
            continue
        is_contiguous = (
            len(indices) == 1
            or (indices[-1] - indices[0] == len(indices) - 1 and np.all(np.diff(indices) == 1))
        )
        if is_contiguous:
            ref_chunk = ref_slice[int(indices[0]) : int(indices[-1]) + 1]
        else:
            ref_chunk = torch.stack([ref_slice[int(i) : int(i) + 1].squeeze(0) for i in indices], dim=0)
        kl_batch, top_batch, batch_abs = compute_batch_kld_top1(ref_chunk, cand_chunk)
        kls.append(kl_batch)
        tops.append(top_batch)
        max_abs = max(max_abs, batch_abs)

    if not kls:
        raise ValueError(f"No rows evaluated for case {case_id}")
    all_kl = np.concatenate(kls)
    all_top = np.concatenate(tops)
    return CaseKLDMetrics(
        case_id=case_id,
        positions=int(all_kl.size),
        stride=stride,
        kld_mean=float(np.mean(all_kl)),
        kld_median=float(np.median(all_kl)),
        kld_p95=float(np.quantile(all_kl, 0.95)),
        kld_p99=float(np.quantile(all_kl, 0.99)),
        kld_max=float(np.max(all_kl)),
        top1_agree=float(np.mean(all_top)),
        max_abs_delta=float(max_abs),
        kld_values=all_kl,
        top1_values=all_top,
    )


def summarize_accuracy_groups(case_metrics: dict[str, CaseKLDMetrics], extraction_method: str) -> dict[str, Any]:
    """Aggregate per-case metrics into schema v1.1 accuracy_vs_bf16 (no PPL)."""

    def _agg(ids: tuple[str, ...]) -> dict[str, Any] | None:
        present = [case_metrics[cid] for cid in ids if cid in case_metrics]
        if not present:
            return None
        kls = np.concatenate([m.kld_values for m in present])
        tops = np.concatenate([m.top1_values for m in present])
        strides = sorted({m.stride for m in present})
        out: dict[str, Any] = {
            "positions": int(kls.size),
            "kld_mean": round(float(np.mean(kls)), 6),
            "kld_median": round(float(np.median(kls)), 6),
            "kld_p99": round(float(np.quantile(kls, 0.99)), 6),
            "top1_agree": round(float(np.mean(tops)), 6),
        }
        if len(strides) == 1:
            out["stride"] = strides[0]
        return out

    all_ids = tuple(case_metrics.keys())
    per_case = {
        cid: {
            "positions": m.positions,
            "stride": m.stride,
            "kld_mean": round(m.kld_mean, 6),
            "kld_median": round(m.kld_median, 6),
            "kld_p99": round(m.kld_p99, 6),
            "top1_agree": round(m.top1_agree, 6),
            "max_abs_delta": round(m.max_abs_delta, 6),
        }
        for cid, m in case_metrics.items()
    }
    return {
        "core6": _agg(CORE6_CASE_IDS),
        "long8k": _agg(LONG8K_CASE_IDS),
        "all": _agg(all_ids),
        "logits_extraction_method": extraction_method,
        "cases": per_case,
    }


def evaluate_dump_directory(
    bf16_dir: Path,
    case_files: dict[str, Path],
    file_format: str,
    extraction_method: str,
    case_strides: dict[str, int] | None = None,
    case_row_indices: dict[str, np.ndarray] | None = None,
) -> dict[str, Any]:
    """Evaluate a set of per-case logit dump files against BF16 reference logits.safetensors."""
    cases_doc, manifest = load_bf16_reference_meta(bf16_dir)
    vocab_size = int(manifest["vocab_size"])
    case_len = {c["id"]: len(c["token_ids"]) for c in cases_doc["cases"]}
    ref_meta = {c["id"]: c for c in manifest["cases"]}
    packed_path = bf16_dir / "logits.safetensors"

    results: dict[str, CaseKLDMetrics] = {}
    with safe_open(str(packed_path), framework="pt", device="cpu") as handle:
        for cid, fpath in case_files.items():
            if cid not in case_len:
                raise ValueError(f"Unknown case_id {cid}")
            tensor_key = ref_meta[cid].get("tensor_key", cid)
            ref_slice = handle.get_slice(tensor_key)
            stride = (case_strides or {}).get(cid, 1)
            if file_format == "psqual":
                it = iter_psqual_chunks(fpath, expected_rows=case_len[cid], expected_vocab=vocab_size)
            elif file_format == "raw_f32":
                idx = (case_row_indices or {}).get(cid)
                it = iter_raw_f32_chunks(fpath, vocab_size=vocab_size, row_indices=idx)
            elif file_format == "strata_bin":
                it = iter_strata_dump_chunks(
                    fpath,
                    expected_vocab=vocab_size,
                    total_prompt_tokens=case_len[cid],
                    stride=stride,
                )
            else:
                raise ValueError(f"Unsupported dump format: {file_format}")
            results[cid] = evaluate_case_stream(cid, ref_slice, it, stride=stride)

    return summarize_accuracy_groups(results, extraction_method=extraction_method)


def compute_kv_quant_deltas(entries: list[dict[str, Any]], uncompressed_kv_by_engine: dict[str, str]) -> list[dict[str, Any]]:
    """Populate delta_kld_vs_uncompressed_kv and delta_top1_vs_uncompressed_kv per engine."""
    baselines: dict[str, dict[str, Any]] = {}
    for row in entries:
        eng = row["engine"]
        if row.get("kv_dtype") == uncompressed_kv_by_engine.get(eng):
            baselines[eng] = row

    enriched: list[dict[str, Any]] = []
    for row in entries:
        item = dict(row)
        base = baselines.get(row["engine"])
        if base is not None:
            # Prefer long8k if available on both, fallback to core6
            if item.get("long8k_kld") is not None and base.get("long8k_kld") is not None:
                item["delta_kld_vs_uncompressed_kv"] = round(item["long8k_kld"] - base["long8k_kld"], 6)
                item["delta_top1_vs_uncompressed_kv"] = round(item["long8k_top1"] - base["long8k_top1"], 6)
            elif item.get("core6_kld") is not None and base.get("core6_kld") is not None:
                item["delta_kld_vs_uncompressed_kv"] = round(item["core6_kld"] - base["core6_kld"], 6)
                item["delta_top1_vs_uncompressed_kv"] = round(item["core6_top1"] - base["core6_top1"], 6)
            if item.get("core6_kld") is not None and base.get("core6_kld") is not None:
                item["delta_core6_kld_vs_uncompressed_kv"] = round(item["core6_kld"] - base["core6_kld"], 6)
                item["delta_core6_top1_vs_uncompressed_kv"] = round(item["core6_top1"] - base["core6_top1"], 6)
        else:
            item.setdefault("delta_kld_vs_uncompressed_kv", None)
            item.setdefault("delta_top1_vs_uncompressed_kv", None)
        enriched.append(item)
    return enriched


def compute_ple_quant_deltas(entries: list[dict[str, Any]], baseline_ple_by_engine: dict[str, str]) -> list[dict[str, Any]]:
    """Populate delta_kld_vs_baseline_ple and delta_top1_vs_baseline_ple per engine."""
    baselines: dict[str, dict[str, Any]] = {}
    for row in entries:
        eng = row["engine"]
        if row.get("ple_format") == baseline_ple_by_engine.get(eng):
            baselines[eng] = row

    enriched: list[dict[str, Any]] = []
    for row in entries:
        item = dict(row)
        base = baselines.get(row["engine"])
        if base is not None:
            if item.get("all_kld") is not None and base.get("all_kld") is not None:
                item["delta_kld_vs_baseline_ple"] = round(item["all_kld"] - base["all_kld"], 6)
                item["delta_top1_vs_baseline_ple"] = round(item["all_top1"] - base["all_top1"], 6)
            elif item.get("core6_kld") is not None and base.get("core6_kld") is not None:
                item["delta_kld_vs_baseline_ple"] = round(item["core6_kld"] - base["core6_kld"], 6)
                item["delta_top1_vs_baseline_ple"] = round(item["core6_top1"] - base["core6_top1"], 6)
        else:
            item.setdefault("delta_kld_vs_baseline_ple", None)
            item.setdefault("delta_top1_vs_baseline_ple", None)
        enriched.append(item)
    return enriched
