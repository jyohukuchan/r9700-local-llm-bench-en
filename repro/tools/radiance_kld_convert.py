#!/usr/bin/env python3
"""Convert official BF16 reference logits.safetensors into Radiance v2.6.0 `radiance-kld-1` format,
and parse Radiance `--kld-out` report + `.rows` into benchmark schema v1.1 accuracy_vs_bf16 (no PPL).
"""

from __future__ import annotations

import argparse
import json
import struct
import time
from pathlib import Path
from typing import Any

import numpy as np
import torch
from safetensors import safe_open

KLD_TOP = 16


def fnv1a64(data: bytes) -> int:
    h = 1469598103934665603
    for b in data:
        h ^= b
        h = (h * 1099511628211) & 0xFFFFFFFFFFFFFFFF
    return h


def convert_bf16_to_radiance_kld_ref(
    bf16_dir: Path,
    out_dir: Path,
    *,
    case_ids: list[str] | None = None,
    chunk_rows: int = 32,
) -> Path:
    """Convert BF16 reference logits to Radiance `radiance-kld-1` directory (CPU-only)."""
    cases_doc = json.loads((bf16_dir / "cases.json").read_text(encoding="utf-8"))
    manifest = json.loads((bf16_dir / "manifest.json").read_text(encoding="utf-8"))
    ref_meta = {c["id"]: c for c in manifest["cases"]}
    vocab_size = int(manifest["vocab_size"])

    allowed = set(case_ids) if case_ids else None
    selected = [c for c in cases_doc["cases"] if allowed is None or c["id"] in allowed]
    if not selected:
        raise ValueError("No cases selected for Radiance kld-ref conversion")

    out_dir.mkdir(parents=True, exist_ok=True)
    logp_path = out_dir / "logp.f16"
    top_path = out_dir / "top.bin"
    rows_path = out_dir / "rows.f32"
    tokens_path = out_dir / "tokens.i32"
    kld_json_path = out_dir / "kld.json"

    all_tokens: list[int] = []
    docs_meta: list[dict[str, Any]] = []
    total_rows = 0

    packed_path = bf16_dir / "logits.safetensors"
    with (
        safe_open(str(packed_path), framework="pt", device="cpu") as handle,
        logp_path.open("wb") as f_logp,
        top_path.open("wb") as f_top,
        rows_path.open("wb") as f_rows,
    ):
        for case in selected:
            cid = str(case["id"])
            ids = [int(t) for t in case["token_ids"]]
            n_pos = len(ids)
            # Radiance scores positions [score_from, n - 1); append one trailing token so all n_pos positions are scored.
            doc_tokens = ids + [ids[-1]]
            docs_meta.append(
                {
                    "source": cid,
                    "tokens": len(doc_tokens),
                    "score_from": 0,
                    "row0": total_rows,
                }
            )
            all_tokens.extend(doc_tokens)

            tensor_key = ref_meta[cid].get("tensor_key", cid)
            ref_slice = handle.get_slice(tensor_key)

            top_dtype = np.dtype([("id", "<i4"), ("lp", "<f4")])
            for start in range(0, n_pos, chunk_rows):
                end = min(n_pos, start + chunk_rows)
                count = end - start
                logits = ref_slice[start:end].to(dtype=torch.float64)
                lp = torch.log_softmax(logits, dim=1)  # [count, V] float64
                probs = torch.exp(lp)
                entropy = -torch.sum(probs * lp, dim=1)  # [count]

                # Next-token NLL (required by Radiance rows.f32 schema; ignored in this benchmark report)
                next_toks = torch.tensor(
                    [doc_tokens[p + 1] for p in range(start, end)],
                    dtype=torch.long,
                )
                ref_nll = -lp[torch.arange(count), next_toks]

                # Top-K exact entries (descending by lp)
                top_vals, top_idx = torch.topk(lp, k=min(KLD_TOP, vocab_size), dim=1, largest=True, sorted=True)
                top_arr = np.empty((count, top_vals.shape[1]), dtype=top_dtype)
                top_arr["id"] = top_idx.numpy().astype(np.int32)
                top_arr["lp"] = top_vals.numpy().astype(np.float32)

                # Write logp.f16
                lp_f16 = lp.to(dtype=torch.float16).numpy().astype("<f2", copy=False)
                f_logp.write(lp_f16.tobytes())
                f_top.write(top_arr.tobytes())

                rows_arr = np.stack(
                    [ref_nll.numpy().astype(np.float32), entropy.numpy().astype(np.float32)],
                    axis=1,
                ).astype("<f4", copy=False)
                f_rows.write(rows_arr.tobytes())

            total_rows += n_pos

    tok_bytes = np.asarray(all_tokens, dtype="<i4").tobytes()
    tokens_path.write_bytes(tok_bytes)

    kld_meta = {
        "format": "radiance-kld-1",
        "model": str(manifest.get("model_id", "Qwen/Qwen4-35B-A3B")),
        "corpus": str(bf16_dir / "cases.json"),
        "corpus_fnv1a64": f"{fnv1a64(tok_bytes):016x}",
        "created": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "n_vocab": vocab_size,
        "top": min(KLD_TOP, vocab_size),
        "rows": total_rows,
        "docs": docs_meta,
    }
    tmp = kld_json_path.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(kld_meta, indent=1) + "\n", encoding="utf-8")
    tmp.replace(kld_json_path)
    return kld_json_path


def parse_radiance_kld_output(
    kld_out_json: Path,
    kld_ref_json: Path,
    core6_ids: tuple[str, ...],
    long8k_ids: tuple[str, ...],
) -> dict[str, Any]:
    """Parse Radiance --kld-out JSON + .rows file into benchmark accuracy_vs_bf16 (strictly no PPL)."""
    ref_meta = json.loads(kld_ref_json.read_text(encoding="utf-8"))
    rows_path = Path(str(kld_out_json) + ".rows")
    n_rows = int(ref_meta["rows"])

    if rows_path.is_file():
        arr = np.frombuffer(rows_path.read_bytes(), dtype="<f4").reshape(n_rows, 4)
        kl_all = np.maximum(0.0, arr[:, 0].astype(np.float64))
        top1_all = arr[:, 3].astype(np.float64)

        doc_slices: dict[str, tuple[int, int]] = {}
        for d in ref_meta["docs"]:
            r0 = int(d["row0"])
            nrows = int(d["tokens"]) - 1 - int(d.get("score_from", 0))
            doc_slices[str(d["source"])] = (r0, r0 + nrows)

        def _agg(ids: tuple[str, ...]) -> dict[str, Any] | None:
            kls = [kl_all[doc_slices[cid][0] : doc_slices[cid][1]] for cid in ids if cid in doc_slices]
            t1s = [top1_all[doc_slices[cid][0] : doc_slices[cid][1]] for cid in ids if cid in doc_slices]
            if not kls:
                return None
            k = np.concatenate(kls)
            t = np.concatenate(t1s)
            return {
                "positions": int(k.size),
                "kld_mean": round(float(np.mean(k)), 6),
                "kld_median": round(float(np.median(k)), 6),
                "kld_p99": round(float(np.quantile(k, 0.99)), 6),
                "top1_agree": round(float(np.mean(t)), 6),
                "stride": 1,
            }

        per_case = {}
        for cid, (r0, r1) in doc_slices.items():
            k = kl_all[r0:r1]
            t = top1_all[r0:r1]
            per_case[cid] = {
                "positions": int(k.size),
                "stride": 1,
                "kld_mean": round(float(np.mean(k)), 6),
                "kld_median": round(float(np.median(k)), 6),
                "kld_p99": round(float(np.quantile(k, 0.99)), 6),
                "top1_agree": round(float(np.mean(t)), 6),
            }

        return {
            "core6": _agg(core6_ids),
            "long8k": _agg(long8k_ids),
            "all": _agg(tuple(doc_slices.keys())),
            "logits_extraction_method": "radiance_kld_ref",
            "cases": per_case,
        }

    # Fallback: parse summary JSON only (without PPL fields)
    rep = json.loads(kld_out_json.read_text(encoding="utf-8"))
    by_src = rep.get("by_source", {})

    def _agg_json(ids: tuple[str, ...]) -> dict[str, Any] | None:
        items = [by_src[cid] for cid in ids if cid in by_src]
        if not items:
            return None
        total_pos = sum(int(x["positions"]) for x in items)
        mean_kld = sum(float(x["kld"]["mean"]) * int(x["positions"]) for x in items) / total_pos
        top1 = sum(float(x["top1_agreement"]) * int(x["positions"]) for x in items) / total_pos
        p99 = max(float(x["kld"]["p99"]) for x in items)
        return {
            "positions": total_pos,
            "kld_mean": round(mean_kld, 6),
            "kld_p99": round(p99, 6),
            "top1_agree": round(top1, 6),
            "stride": 1,
        }

    return {
        "core6": _agg_json(core6_ids),
        "long8k": _agg_json(long8k_ids),
        "all": _agg_json(tuple(by_src.keys())),
        "logits_extraction_method": "radiance_kld_ref",
        "cases": {
            cid: {
                "positions": int(x["positions"]),
                "stride": 1,
                "kld_mean": round(float(x["kld"]["mean"]), 6),
                "kld_median": round(float(x["kld"]["median"]), 6),
                "kld_p99": round(float(x["kld"]["p99"]), 6),
                "top1_agree": round(float(x["top1_agreement"]), 6),
            }
            for cid, x in by_src.items()
        },
    }


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--bf16-dir", type=Path, required=True)
    p.add_argument("--out-dir", type=Path, required=True)
    p.add_argument("--case-ids", default="")
    p.add_argument("--chunk-rows", type=int, default=32)
    args = p.parse_args()
    case_ids = [c.strip() for c in args.case_ids.split(",") if c.strip()] or None
    out = convert_bf16_to_radiance_kld_ref(args.bf16_dir, args.out_dir, case_ids=case_ids, chunk_rows=args.chunk_rows)
    print(f"Wrote Radiance kld-ref manifest: {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
