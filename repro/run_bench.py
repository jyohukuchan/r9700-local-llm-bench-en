#!/usr/bin/env python3
"""Portable standalone CLI for the R9700 Local LLM Benchmark reproducibility kit.

Run from the site root (the parent directory of ``repro/``):
    PYTHONPATH=. python3 -m repro.run_bench verify-cases
    PYTHONPATH=. python3 -m repro.run_bench print-cmd --engine shelf
    PYTHONPATH=. python3 -m repro.run_bench speed --engine shelf --base-url http://127.0.0.1:18195
    PYTHONPATH=. python3 -m repro.run_bench kld --bf16-dir ./bf16_ref --dump-dir ./dumps --format psqual
"""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path
from typing import Any

# Support both `python3 -m repro.run_bench` and direct `python3 repro/run_bench.py`
if __package__ in (None, ""):
    _parent = str(Path(__file__).resolve().parent.parent)
    if _parent not in sys.path:
        sys.path.insert(0, _parent)
    from repro.bench_config import (  # type: ignore[no-redef]
        ALL_CASE_IDS,
        CASES_EXPECTED_SHA256,
        CONCURRENCY_LEVELS,
        CONCURRENCY_OUTPUT_TOKENS,
        CONCURRENCY_PROMPT_TOKENS,
        CONTEXT_LENGTHS,
        CORE6_CASE_IDS,
        CTX_SWEEP_ENABLE_THINKING,
        CTX_SWEEP_OUTPUT_TOKENS,
        ENGINE_ORDER,
        ENGINE_SPECS,
        LONG8K_CASE_IDS,
        MIN_USER_DECODE_TPS,
        REASONING_EFFORT,
        THINKING_BUDGET_TOKENS,
    )
    from repro.speed_bench import run_openai_speed_matrix, wait_for_http_ready  # type: ignore[no-redef]
else:
    from .bench_config import (
        ALL_CASE_IDS,
        CASES_EXPECTED_SHA256,
        CONCURRENCY_LEVELS,
        CONCURRENCY_OUTPUT_TOKENS,
        CONCURRENCY_PROMPT_TOKENS,
        CONTEXT_LENGTHS,
        CORE6_CASE_IDS,
        CTX_SWEEP_ENABLE_THINKING,
        CTX_SWEEP_OUTPUT_TOKENS,
        ENGINE_ORDER,
        ENGINE_SPECS,
        LONG8K_CASE_IDS,
        MIN_USER_DECODE_TPS,
        REASONING_EFFORT,
        THINKING_BUDGET_TOKENS,
    )
    from .speed_bench import run_openai_speed_matrix, wait_for_http_ready

REPRO_DIR = Path(__file__).resolve().parent


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(4 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def _sha256_token_ids(token_ids: list[int]) -> str:
    payload = json.dumps(token_ids, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def _parse_int_csv(raw: str) -> tuple[int, ...]:
    vals = [int(x.strip()) for x in raw.split(",") if x.strip()]
    if not vals:
        raise ValueError("Expected at least one integer value")
    return tuple(vals)


def _parse_context_csv(raw: str) -> tuple[tuple[str, int], ...]:
    if raw.strip().lower() in ("", "none", "skip"):
        return ()
    label_by_len = {n: lbl for lbl, n in CONTEXT_LENGTHS}
    out: list[tuple[str, int]] = []
    for item in raw.split(","):
        tok = item.strip()
        if not tok:
            continue
        n = int(tok)
        lbl = label_by_len.get(n, f"{n // 1024}Ki" if n % 1024 == 0 else str(n))
        out.append((lbl, n))
    return tuple(out)


def cmd_verify_cases(args: argparse.Namespace) -> int:
    cases_path = Path(args.cases_file)
    meta_path = Path(args.meta_file)
    actual_sha = _sha256_file(cases_path)
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    expected_sha = str(meta.get("cases_sha256", CASES_EXPECTED_SHA256))
    if actual_sha != expected_sha:
        print(f"ERROR: cases.json SHA-256 mismatch: got {actual_sha}, expected {expected_sha}", file=sys.stderr)
        return 1

    cases_doc = json.loads(cases_path.read_text(encoding="utf-8"))
    cases = cases_doc.get("cases", [])
    expected_by_id = {c["id"]: c for c in meta.get("cases", [])}
    total_tokens = 0
    for c in cases:
        cid = str(c["id"])
        ids = [int(t) for t in c["token_ids"]]
        total_tokens += len(ids)
        exp = expected_by_id.get(cid)
        if exp is None:
            print(f"ERROR: unexpected case id {cid!r}", file=sys.stderr)
            return 1
        if len(ids) != int(exp["token_count"]):
            print(f"ERROR: {cid} token_count mismatch: {len(ids)} != {exp['token_count']}", file=sys.stderr)
            return 1
        tok_sha = _sha256_token_ids(ids)
        if tok_sha != exp["input_token_ids_sha256"]:
            print(f"ERROR: {cid} token_ids SHA-256 mismatch", file=sys.stderr)
            return 1

    if len(cases) != len(expected_by_id) or total_tokens != int(meta["total_positions"]):
        print(
            f"ERROR: summary mismatch: {len(cases)} cases / {total_tokens} tokens vs "
            f"{len(expected_by_id)} cases / {meta['total_positions']} tokens",
            file=sys.stderr,
        )
        return 1

    print(
        f"OK: {cases_path.name} verified ({len(cases)} cases, {total_tokens} tokens, sha256={actual_sha})"
    )
    return 0


def cmd_print_cmd(args: argparse.Namespace) -> int:
    specs = json.loads((REPRO_DIR / "engine_specs.json").read_text(encoding="utf-8"))
    if args.section == "section2":
        print(json.dumps(specs["section2_profiles"], indent=2))
        return 0
    if args.section == "kv_tier":
        print(json.dumps(specs["section3_and_4_kv_tiering"], indent=2))
        return 0

    targets = list(ENGINE_ORDER) if args.engine == "all" else [args.engine]
    out: dict[str, Any] = {}
    for eng in targets:
        entry = specs["engines"][eng]
        if args.section == "all":
            out[eng] = entry
        elif args.section == "speed":
            out[eng] = {
                "speed_server_commands": entry["speed_server_commands"],
                "option_b_payload": entry["option_b_payload"],
                "configs": entry["configs"],
            }
        elif args.section == "kld":
            out[eng] = {
                "kld_command_template": entry["kld_command_template"],
                "logits_tool": entry["logits_tool"],
                "kv_sweep_dtypes": entry["kv_sweep_dtypes"],
                "ple_sweep_formats": entry["ple_sweep_formats"],
            }
        elif args.section == "build":
            out[eng] = {
                "repo_url": entry["repo_url"],
                "branch": entry.get("branch"),
                "commit_sha": entry["commit_sha"],
                "patches": entry["patches"],
                "build_commands": entry["build_commands"],
            }
        elif args.section == "models":
            out[eng] = {
                "hf_repo": entry["hf_repo"],
                "hf_revision": entry.get("hf_revision"),
                "hf_files": entry.get("hf_files", []),
                "aux_hf_repos": entry.get("aux_hf_repos", []),
                "local_conversion_commands": entry.get("local_conversion_commands", []),
            }
    print(json.dumps(out, indent=2))
    return 0


def cmd_speed(args: argparse.Namespace) -> int:
    spec = ENGINE_SPECS[args.engine]
    conc_levels = () if args.concurrency.strip().lower() in ("skip", "none") else _parse_int_csv(args.concurrency)
    ctx_lengths = _parse_context_csv(args.contexts)
    if not conc_levels and not ctx_lengths:
        raise ValueError("Select at least one sweep")
    if args.engine in ("tensorfold", "rad") and conc_levels and ctx_lengths:
        raise ValueError("Use separate server profiles: --contexts none, then --concurrency none")
    max_conc = args.max_concurrency if args.max_concurrency is not None else spec.max_concurrency
    ignore_eos = spec.supports_ignore_eos if args.ignore_eos is None else bool(args.ignore_eos)
    min_tps: float | None = None if args.min_user_tps <= 0 else float(args.min_user_tps)

    if args.wait_ready_url:
        ok = wait_for_http_ready(args.wait_ready_url, timeout_sec=args.wait_ready_timeout)
        if not ok:
            print(f"ERROR: server not ready at {args.wait_ready_url}", file=sys.stderr)
            return 1

    result = run_openai_speed_matrix(
        args.base_url,
        args.model,
        engine=args.engine,
        max_concurrency=max_conc,
        concurrency_levels=conc_levels,
        context_lengths=ctx_lengths,
        output_tokens=args.output_tokens,
        ctx_output_tokens=args.ctx_output_tokens,
        concurrency_prompt_tokens=args.prompt_tokens,
        thinking_budget_tokens=args.thinking_budget,
        reasoning_effort=args.reasoning_effort,
        ctx_enable_thinking=CTX_SWEEP_ENABLE_THINKING,
        min_user_decode_tps=min_tps,
        repeats=args.repeats,
        ignore_eos=ignore_eos,
        warmup=not args.no_warmup,
    )
    payload = {
        "engine": args.engine,
        "base_url": args.base_url,
        "model": args.model,
        "speed": result,
    }
    text = json.dumps(payload, indent=2) + "\n"
    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(text, encoding="utf-8")
        print(f"Wrote speed benchmark results to {out_path}")
    else:
        print(text, end="")
    return 0


def cmd_kld(args: argparse.Namespace) -> int:
    if args.format == "radiance_kld_out":
        import importlib.util

        conv_path = REPRO_DIR / "tools" / "radiance_kld_convert.py"
        spec = importlib.util.spec_from_file_location("radiance_kld_convert", conv_path)
        if spec is None or spec.loader is None:
            raise RuntimeError(f"Unable to load {conv_path}")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        if not args.radiance_ref_json:
            print("ERROR: --radiance-ref-json is required when --format radiance_kld_out", file=sys.stderr)
            return 2
        res = mod.parse_radiance_kld_output(
            Path(args.dump_dir),
            Path(args.radiance_ref_json),
            CORE6_CASE_IDS,
            LONG8K_CASE_IDS,
        )
    else:
        import numpy as np

        if __package__ in (None, ""):
            from repro.kld_eval import evaluate_dump_directory  # type: ignore[no-redef]
        else:
            from .kld_eval import evaluate_dump_directory

        dump_dir = Path(args.dump_dir)
        case_files: dict[str, Path] = {}
        case_row_indices: dict[str, Any] | None = None

        if args.dump_manifest:
            dm = json.loads(Path(args.dump_manifest).read_text(encoding="utf-8"))
            case_row_indices = {}
            for item in dm["cases"]:
                cid = str(item["id"])
                fpath = Path(item.get("logits_file") or item.get("file"))
                if not fpath.is_absolute() and not fpath.exists():
                    fpath = dump_dir / fpath.name
                case_files[cid] = fpath
                if "positions" in item:
                    case_row_indices[cid] = np.asarray(item["positions"], dtype=np.int64)
            if not case_row_indices:
                case_row_indices = None
        else:
            suffix = {"psqual": ".psqual", "raw_f32": ".f32", "strata_bin": ".bin"}[args.format]
            for cid in ALL_CASE_IDS:
                cand = dump_dir / f"{cid}{suffix}"
                if cand.is_file():
                    case_files[cid] = cand
            if not case_files:
                print(f"ERROR: no *{suffix} case dump files found in {dump_dir}", file=sys.stderr)
                return 2

        extraction = args.extraction_method or ("ctypes_abi" if args.dump_manifest and "yasakani" in args.dump_manifest else "native_fp32")
        res = evaluate_dump_directory(
            Path(args.bf16_dir),
            case_files,
            file_format=args.format,
            extraction_method=extraction,
            case_row_indices=case_row_indices,
        )

    text = json.dumps(res, indent=2) + "\n"
    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(text, encoding="utf-8")
        print(f"Wrote KLD evaluation results to {out_path}")
    else:
        print(text, end="")
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="python3 -m repro.run_bench",
        description="Portable R9700 Local LLM Benchmark runner (Option B speed + FP64 full-vocab KLD).",
    )
    sub = p.add_subparsers(dest="command", required=True)

    sp_verify = sub.add_parser("verify-cases", help="Verify repro/cases.json SHA-256 and per-case token hashes")
    sp_verify.add_argument("--cases-file", default=str(REPRO_DIR / "cases.json"))
    sp_verify.add_argument("--meta-file", default=str(REPRO_DIR / "expected_bf16_ref_meta.json"))
    sp_verify.set_defaults(func=cmd_verify_cases)

    sp_cmd = sub.add_parser("print-cmd", help="Print build, model, speed, KLD, or Section 2/3/4 templates")
    sp_cmd.add_argument("--engine", choices=("all", *ENGINE_ORDER), default="all")
    sp_cmd.add_argument(
        "--section",
        choices=("all", "speed", "kld", "build", "models", "section2", "kv_tier"),
        default="all",
    )
    sp_cmd.set_defaults(func=cmd_print_cmd)

    sp_speed = sub.add_parser(
        "speed",
        help="Run Option B speed matrix (pp2048->tg1024, think<=512, <10 tok/s/user cutoff) against an OpenAI endpoint",
    )
    sp_speed.add_argument("--engine", choices=ENGINE_ORDER, required=True)
    sp_speed.add_argument("--base-url", required=True, help="OpenAI server base URL, e.g. http://127.0.0.1:18195")
    sp_speed.add_argument("--model", default="qwen4-35b-a3b", help="Model name sent in /v1/chat/completions")
    sp_speed.add_argument("--out", default=None, help="Optional JSON output file path")
    sp_speed.add_argument(
        "--concurrency",
        default=",".join(str(c) for c in CONCURRENCY_LEVELS),
        help="Comma-separated concurrency levels or none (default: 1,2,4,8,16)",
    )
    sp_speed.add_argument(
        "--contexts",
        default=",".join(str(n) for _, n in CONTEXT_LENGTHS),
        help="Comma-separated ctx_sweep lengths or 'none' (default: 2048,16384,131072)",
    )
    sp_speed.add_argument("--prompt-tokens", type=int, default=CONCURRENCY_PROMPT_TOKENS)
    sp_speed.add_argument("--output-tokens", type=int, default=CONCURRENCY_OUTPUT_TOKENS)
    sp_speed.add_argument("--ctx-output-tokens", type=int, default=CTX_SWEEP_OUTPUT_TOKENS)
    sp_speed.add_argument("--thinking-budget", type=int, default=THINKING_BUDGET_TOKENS)
    sp_speed.add_argument("--reasoning-effort", default=REASONING_EFFORT)
    sp_speed.add_argument(
        "--min-user-tps",
        type=float,
        default=MIN_USER_DECODE_TPS,
        help="Early-stop cutoff in tok/s/user (default: 10.0; <=0 disables cutoff)",
    )
    sp_speed.add_argument("--max-concurrency", type=int, default=None, help="Override engine max_concurrency")
    sp_speed.add_argument("--repeats", type=int, default=None, help="Override repeat count per cell")
    sp_speed.add_argument("--ignore-eos", dest="ignore_eos", action="store_true", default=None)
    sp_speed.add_argument("--no-ignore-eos", dest="ignore_eos", action="store_false")
    sp_speed.add_argument("--no-warmup", action="store_true", help="Skip initial warmup request")
    sp_speed.add_argument("--wait-ready-url", default=None, help="Optional readiness URL to poll before starting")
    sp_speed.add_argument("--wait-ready-timeout", type=int, default=180)
    sp_speed.set_defaults(func=cmd_speed)

    sp_kld = sub.add_parser("kld", help="Evaluate dumped logits against local BF16 reference logits.safetensors")
    sp_kld.add_argument("--bf16-dir", required=True, help="Directory with logits.safetensors, manifest.json, cases.json")
    sp_kld.add_argument("--dump-dir", required=True, help="Directory with dumped case files (or Radiance kld-out JSON)")
    sp_kld.add_argument(
        "--format",
        choices=("psqual", "raw_f32", "strata_bin", "radiance_kld_out"),
        required=True,
    )
    sp_kld.add_argument("--dump-manifest", default=None, help="Optional dump manifest JSON (for yasakani/hipfire/rad)")
    sp_kld.add_argument("--radiance-ref-json", default=None, help="Path to radiance kld.json (for radiance_kld_out)")
    sp_kld.add_argument("--extraction-method", default=None)
    sp_kld.add_argument("--out", default=None, help="Optional JSON output file path")
    sp_kld.set_defaults(func=cmd_kld)

    return p


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return int(args.func(args))


if __name__ == "__main__":
    raise SystemExit(main())
