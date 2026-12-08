#!/usr/bin/env python3
"""Lightweight Python ctypes wrapper around YASAKANI v0.6.7 libyskn_qwen4.so for full-vocab FP32 logits dump.

Matches include/yskn_qwen4_abi.h (ABI v1) verbatim.
Supports --check-abi (CPU-only verification without GPU allocation).
"""

from __future__ import annotations

import argparse
import ctypes
import json
import sys
from pathlib import Path
from typing import Any

import numpy as np

YSKN_Q4_VOCAB_SIZE = 248320
YSKN_Q4_KV_ROTG4 = 0
YSKN_Q4_KV_BF16 = 1
YSKN_Q4_PLE_AUTO = 0
YSKN_Q4_PLE_FP8_PINNED = 1
YSKN_Q4_PLE_Q4_PINNED = 2
YSKN_Q4_PLE_MMAP = 3
YSKN_Q4_DRAFT_NONE = 0

KV_MODE_MAP = {
    "rotg4": YSKN_Q4_KV_ROTG4,
    "bf16": YSKN_Q4_KV_BF16,
}

PLE_MODE_MAP = {
    "auto": YSKN_Q4_PLE_AUTO,
    "fp8_pinned": YSKN_Q4_PLE_FP8_PINNED,
    "q4_pinned": YSKN_Q4_PLE_Q4_PINNED,
    "mmap": YSKN_Q4_PLE_MMAP,
}


class YsknQ4CreateParams(ctypes.Structure):
    _fields_ = [
        ("struct_size", ctypes.c_uint32),
        ("flags", ctypes.c_int32),
        ("yq4_path", ctypes.c_char_p),
        ("ple_path", ctypes.c_char_p),
        ("draft_path", ctypes.c_char_p),
        ("max_ctx", ctypes.c_int32),
        ("device", ctypes.c_int32),
        ("kv_mode", ctypes.c_int32),
        ("ple_mode", ctypes.c_int32),
        ("draft_mode", ctypes.c_int32),
        ("use_graph", ctypes.c_int32),
    ]


class YsknQ4Info(ctypes.Structure):
    _fields_ = [
        ("struct_size", ctypes.c_uint32),
        ("abi_version", ctypes.c_int32),
        ("vocab_size", ctypes.c_int32),
        ("hidden_size", ctypes.c_int32),
        ("num_layers", ctypes.c_int32),
        ("max_ctx", ctypes.c_int32),
        ("kv_mode", ctypes.c_int32),
        ("ple_mode", ctypes.c_int32),
        ("draft_mode", ctypes.c_int32),
        ("draft_block_size", ctypes.c_int32),
        ("vram_bytes", ctypes.c_uint64),
        ("host_ple_bytes", ctypes.c_uint64),
        ("fixed_state_bytes", ctypes.c_uint64),
    ]


def load_yasakani_lib(lib_path: Path) -> ctypes.CDLL:
    lib = ctypes.CDLL(str(lib_path))
    lib.yskn_q4_create.argtypes = [ctypes.POINTER(YsknQ4CreateParams)]
    lib.yskn_q4_create.restype = ctypes.c_void_p

    lib.yskn_q4_free.argtypes = [ctypes.c_void_p]
    lib.yskn_q4_free.restype = None

    lib.yskn_q4_reset.argtypes = [ctypes.c_void_p]
    lib.yskn_q4_reset.restype = ctypes.c_int32

    lib.yskn_q4_prefill.argtypes = [
        ctypes.c_void_p,
        ctypes.POINTER(ctypes.c_int32),
        ctypes.c_int32,
        ctypes.POINTER(ctypes.c_int32),
    ]
    lib.yskn_q4_prefill.restype = ctypes.c_int32

    lib.yskn_q4_step.argtypes = [
        ctypes.c_void_p,
        ctypes.c_int32,
        ctypes.c_int32,
        ctypes.POINTER(ctypes.c_int32),
    ]
    lib.yskn_q4_step.restype = ctypes.c_int32

    lib.yskn_q4_get_logits.argtypes = [
        ctypes.c_void_p,
        ctypes.POINTER(ctypes.c_float),
        ctypes.c_int32,
    ]
    lib.yskn_q4_get_logits.restype = ctypes.c_int32

    lib.yskn_q4_vocab_size.argtypes = [ctypes.c_void_p]
    lib.yskn_q4_vocab_size.restype = ctypes.c_int32

    lib.yskn_q4_kv_bytes_per_tok.argtypes = [ctypes.c_void_p]
    lib.yskn_q4_kv_bytes_per_tok.restype = ctypes.c_int64

    lib.yskn_q4_last_error.argtypes = []
    lib.yskn_q4_last_error.restype = ctypes.c_char_p

    lib.yskn_q4_build_info.argtypes = []
    lib.yskn_q4_build_info.restype = ctypes.c_char_p

    return lib


def dump_cases_logits(
    lib_path: Path,
    model_path: Path,
    ple_path: Path,
    cases_json: Path,
    out_dir: Path,
    *,
    kv_mode: str = "rotg4",
    ple_mode: str = "auto",
    max_ctx: int = 16384,
    device: int = 0,
    case_ids: list[str] | None = None,
    long8k_tail: int = 0,
    use_graph: int = 1,
) -> dict[str, Any]:
    """Dump full-vocab FP32 logits per case via libyskn_qwen4.so C ABI."""
    if ctypes.sizeof(YsknQ4CreateParams) != 56:
        raise RuntimeError(f"Unexpected YsknQ4CreateParams size {ctypes.sizeof(YsknQ4CreateParams)} != 56")

    lib = load_yasakani_lib(lib_path)
    cases_doc = json.loads(cases_json.read_text(encoding="utf-8"))
    allowed = set(case_ids) if case_ids else None
    cases = [c for c in cases_doc["cases"] if allowed is None or c["id"] in allowed]
    if not cases:
        raise ValueError("No cases selected for YASAKANI logits dump")

    model_b = str(model_path).encode("utf-8")
    ple_b = str(ple_path).encode("utf-8")
    params = YsknQ4CreateParams(
        struct_size=ctypes.sizeof(YsknQ4CreateParams),
        flags=0,
        yq4_path=model_b,
        ple_path=ple_b,
        draft_path=None,
        max_ctx=max_ctx,
        device=device,
        kv_mode=KV_MODE_MAP[kv_mode.lower()],
        ple_mode=PLE_MODE_MAP[ple_mode.lower()],
        draft_mode=YSKN_Q4_DRAFT_NONE,
        use_graph=use_graph,
    )

    eng = lib.yskn_q4_create(ctypes.byref(params))
    if not eng:
        err = lib.yskn_q4_last_error().decode("utf-8", errors="replace")
        raise RuntimeError(f"yskn_q4_create failed: {err}")

    out_dir.mkdir(parents=True, exist_ok=True)
    manifest_cases: list[dict[str, Any]] = []
    try:
        vocab_size = int(lib.yskn_q4_vocab_size(eng))
        if vocab_size <= 0:
            vocab_size = YSKN_Q4_VOCAB_SIZE
        buf = np.empty((vocab_size,), dtype=np.float32)
        buf_ptr = buf.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
        next_tok = ctypes.c_int32(0)

        for case in cases:
            cid = str(case["id"])
            ids = [int(t) for t in case["token_ids"]]
            n = len(ids)
            rc = lib.yskn_q4_reset(eng)
            if rc != 0:
                raise RuntimeError(f"yskn_q4_reset failed rc={rc}: {lib.yskn_q4_last_error().decode()}")

            out_file = out_dir / f"{cid}.f32"
            positions: list[int] = []

            # Optional hybrid mode for >4096-token cases: fast chunked prefill prefix, then step tail
            prefix_n = 0
            if long8k_tail > 0 and n > 4096 and n > long8k_tail:
                prefix_n = n - long8k_tail

            with out_file.open("wb") as f:
                if prefix_n > 0:
                    prefix_arr = (ctypes.c_int32 * prefix_n)(*ids[:prefix_n])
                    rc = lib.yskn_q4_prefill(eng, prefix_arr, prefix_n, ctypes.byref(next_tok))
                    if rc != 0:
                        raise RuntimeError(f"yskn_q4_prefill failed on {cid}: rc={rc}")
                    # Prefill gives logits for position prefix_n - 1
                    rc = lib.yskn_q4_get_logits(eng, buf_ptr, vocab_size)
                    if rc != 0:
                        raise RuntimeError(f"yskn_q4_get_logits failed on {cid}: rc={rc}")
                    f.write(buf.tobytes())
                    positions.append(prefix_n - 1)

                for pos in range(prefix_n, n):
                    rc = lib.yskn_q4_step(eng, int(ids[pos]), use_graph, ctypes.byref(next_tok))
                    if rc != 0:
                        raise RuntimeError(f"yskn_q4_step failed on {cid} pos={pos}: rc={rc}")
                    rc = lib.yskn_q4_get_logits(eng, buf_ptr, vocab_size)
                    if rc != 0:
                        raise RuntimeError(f"yskn_q4_get_logits failed on {cid} pos={pos}: rc={rc}")
                    f.write(buf.tobytes())
                    positions.append(pos)

            manifest_cases.append(
                {
                    "id": cid,
                    "logits_file": str(out_file),
                    "positions": positions,
                    "vocab_size": vocab_size,
                }
            )
            print(f"[yasakani_dump_logits] {cid}: {len(positions)}/{n} rows -> {out_file}", flush=True)
    finally:
        lib.yskn_q4_free(eng)

    manifest = {
        "engine": "yasakani",
        "kv_mode": kv_mode,
        "ple_path": str(ple_path),
        "build_info": lib.yskn_q4_build_info().decode("utf-8", errors="replace"),
        "cases": manifest_cases,
    }
    manifest_path = out_dir / "yasakani_dump_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "--lib",
        type=Path,
        default=Path("build_hip/bin/libyskn_qwen4.so"),
    )
    p.add_argument("--check-abi", action="store_true", help="CPU-only: load shared library and verify C ABI exports")
    p.add_argument("--model", type=Path, default=None)
    p.add_argument("--ple", type=Path, default=None)
    p.add_argument("--cases-json", type=Path, default=None)
    p.add_argument("--out-dir", type=Path, default=None)
    p.add_argument("--kv-mode", choices=sorted(KV_MODE_MAP.keys()), default="rotg4")
    p.add_argument("--ple-mode", choices=sorted(PLE_MODE_MAP.keys()), default="auto")
    p.add_argument("--max-ctx", type=int, default=16384)
    p.add_argument("--device", type=int, default=0)
    p.add_argument("--case-ids", default="")
    p.add_argument("--long8k-tail", type=int, default=0)
    p.add_argument("--use-graph", type=int, choices=[0, 1], default=1)
    args = p.parse_args()

    if args.check_abi:
        lib = load_yasakani_lib(args.lib)
        info = lib.yskn_q4_build_info().decode("utf-8", errors="replace")
        kv_default = int(lib.yskn_q4_kv_bytes_per_tok(None))
        print(
            json.dumps(
                {
                    "lib": str(args.lib),
                    "build_info": info,
                    "create_params_bytes": ctypes.sizeof(YsknQ4CreateParams),
                    "info_struct_bytes": ctypes.sizeof(YsknQ4Info),
                    "default_kv_bytes_per_tok": kv_default,
                },
                indent=2,
            )
        )
        return 0

    if not (args.model and args.ple and args.cases_json and args.out_dir):
        print("ERROR: --model, --ple, --cases-json, and --out-dir are required unless --check-abi", file=sys.stderr)
        return 2

    case_ids = [c.strip() for c in args.case_ids.split(",") if c.strip()] or None
    dump_cases_logits(
        args.lib,
        args.model,
        args.ple,
        args.cases_json,
        args.out_dir,
        kv_mode=args.kv_mode,
        ple_mode=args.ple_mode,
        max_ctx=args.max_ctx,
        device=args.device,
        case_ids=case_ids,
        long8k_tail=args.long8k_tail,
        use_graph=args.use_graph,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
