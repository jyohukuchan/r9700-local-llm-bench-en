#!/usr/bin/env python3
"""Generate clean BF16 reference logits locally from official Qwen/Qwen4-35B-A3B weights.

Designed for self-contained execution on a single 80 GiB-class GPU (with automatic CPU PLE
offload) or a multi-GPU host. Evaluates ``repro/cases.json`` in ``bfloat16`` with
``attn_implementation="eager"`` and ``use_cache=False``, verifies finite logits and exact
shapes, and writes ``cases.json``, ``logits.safetensors``, and ``manifest.json``.
"""

from __future__ import annotations

import argparse
import atexit
import contextlib
import gc
import hashlib
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any

DEFAULT_MODEL_ID = "Qwen/Qwen4-35B-A3B"
DEFAULT_REVISION = "849378c8db0d4537b7c6731738147378729d8920"
DEFAULT_CASES_FILE = Path(__file__).resolve().parent / "cases.json"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(4 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def sha256_token_ids_json(token_ids: list[int]) -> str:
    payload = json.dumps(token_ids, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def get_vocab_size(config: Any) -> int:
    vocab = getattr(config, "vocab_size", None)
    if vocab is None:
        text_cfg = getattr(config, "text_config", None)
        if text_cfg is not None:
            vocab = getattr(text_cfg, "vocab_size", None)
    if not isinstance(vocab, int) or vocab <= 0:
        raise ValueError(f"Could not determine valid vocab_size from config: {type(config).__name__}")
    return vocab


def _read_mem_available_gib() -> int | None:
    try:
        meminfo = Path("/proc/meminfo").read_text(encoding="utf-8")
    except OSError:
        return None
    for key in ("MemAvailable:", "MemTotal:"):
        for line in meminfo.splitlines():
            if line.startswith(key):
                parts = line.split()
                if len(parts) >= 2 and parts[1].isdigit():
                    return int(parts[1]) // (1024 * 1024)
    return None


def build_max_memory(headroom_gb: float | None = None) -> tuple[dict[int | str, str] | None, int | None]:
    import torch

    if not torch.cuda.is_available():
        return None, None
    max_memory: dict[int | str, str] = {}
    first_usable_gib: int | None = None
    for idx in range(torch.cuda.device_count()):
        total_gib = torch.cuda.get_device_properties(idx).total_memory / (1024**3)
        if headroom_gb is not None:
            reserve = float(headroom_gb)
        elif total_gib >= 40.0:
            reserve = max(7.0, round(total_gib * 0.10, 1))
        else:
            reserve = max(2.0, round(total_gib * 0.12, 1))
        usable_gib = max(1, int(total_gib - reserve))
        max_memory[idx] = f"{usable_gib}GiB"
        if idx == 0:
            first_usable_gib = usable_gib
    mem_avail_gib = _read_mem_available_gib()
    if mem_avail_gib is not None and mem_avail_gib >= 4:
        max_memory["cpu"] = f"{max(2, int(mem_avail_gib * 0.90))}GiB"
    return max_memory, first_usable_gib


def _build_ple_offload_device_map(
    cfg: Any,
    loader_cls: Any,
    usable_gpu_gib: int | None,
    device_count: int,
) -> dict[str, Any] | None:
    if device_count != 1 or usable_gpu_gib is None or usable_gpu_gib < 67:
        return None
    model_type = getattr(cfg, "model_type", None)
    text_cfg = getattr(cfg, "text_config", None) or cfg
    text_model_type = getattr(text_cfg, "model_type", None)
    if model_type not in ("qwen4_moe", "qwen4_exp") and text_model_type not in ("qwen4_moe_text", "qwen4_exp_text"):
        return None
    ple_layer_ids = getattr(text_cfg, "ple_layer_ids", None) or []
    if not ple_layer_ids:
        return None
    prefix = "model.layers" if "ForCausalLM" in getattr(loader_cls, "__name__", "") else "model.language_model.layers"
    dmap: dict[str, Any] = {"": 0}
    for lid in ple_layer_ids:
        dmap[f"{prefix}.{int(lid) - 1}.ple.ple_embedding.ngram_embedding"] = "cpu"
    return dmap


def _build_multi_gpu_ple_device_map(
    cfg: Any,
    loader_cls: Any,
    device_count: int,
) -> dict[str, Any] | None:
    if device_count <= 1:
        return None
    model_type = getattr(cfg, "model_type", None)
    text_cfg = getattr(cfg, "text_config", None) or cfg
    text_model_type = getattr(text_cfg, "model_type", None)
    if model_type not in ("qwen4_moe", "qwen4_exp") and text_model_type not in ("qwen4_moe_text", "qwen4_exp_text"):
        return None
    ple_layer_ids = getattr(text_cfg, "ple_layer_ids", None) or []
    num_layers = getattr(text_cfg, "num_hidden_layers", None)
    if not ple_layer_ids or not isinstance(num_layers, int) or num_layers <= 0:
        return None
    is_causal = "ForCausalLM" in getattr(loader_cls, "__name__", "")
    base_prefix = "model" if is_causal else "model.language_model"
    dmap: dict[str, Any] = {}
    if not is_causal and getattr(cfg, "vision_config", None) is not None:
        dmap["model.visual"] = "cpu"
    dmap[f"{base_prefix}.embed_tokens"] = 0
    dmap[f"{base_prefix}.rotary_emb"] = 0
    for idx in range(num_layers):
        dmap[f"{base_prefix}.layers.{idx}"] = (idx * device_count) // num_layers
    if getattr(text_cfg, "hc_count", 0):
        dmap[f"{base_prefix}.hyper_connection_mixer"] = device_count - 1
    else:
        dmap[f"{base_prefix}.norm"] = device_count - 1
    dmap["lm_head"] = device_count - 1
    for lid in ple_layer_ids:
        dmap[f"{base_prefix}.layers.{int(lid) - 1}.ple.ple_embedding.ngram_embedding"] = "cpu"
    return dmap


@contextlib.contextmanager
def _guard_caching_allocator_warmup():
    """Disable transformers' caching_allocator_warmup to avoid double-allocation OOM."""
    import importlib

    patched: list[tuple[Any, str, Any]] = []
    noop = lambda *args, **kwargs: None  # noqa: E731
    for mod_name in ("transformers.modeling_utils", "transformers.core_model_loading"):
        mod = sys.modules.get(mod_name)
        if mod is None:
            try:
                mod = importlib.import_module(mod_name)
            except Exception:
                mod = None
        if mod is not None and hasattr(mod, "caching_allocator_warmup"):
            patched.append((mod, "caching_allocator_warmup", getattr(mod, "caching_allocator_warmup")))
            setattr(mod, "caching_allocator_warmup", noop)
    try:
        yield
    finally:
        for mod, attr, orig in patched:
            setattr(mod, attr, orig)


@contextlib.contextmanager
def _guard_streaming_ngram_load(offload_dir: Path):
    """Avoid multi-shard mmap RSS bloat and stream PLE ngram_embedding via file-backed mmap."""
    import ctypes
    import importlib

    orig_async_env = os.environ.get("HF_DEACTIVATE_ASYNC_LOAD")
    os.environ["HF_DEACTIVATE_ASYNC_LOAD"] = "1"

    try:
        libc = ctypes.CDLL("libc.so.6")
        malloc_trim = getattr(libc, "malloc_trim", None)
    except Exception:
        malloc_trim = None

    patched: list[tuple[Any, str, Any]] = []
    mods: list[Any] = []
    for mod_name in ("transformers.modeling_utils", "transformers.core_model_loading"):
        mod = sys.modules.get(mod_name)
        if mod is None:
            try:
                mod = importlib.import_module(mod_name)
            except Exception:
                mod = None
        if mod is not None and hasattr(mod, "convert_and_load_state_dict_in_model"):
            mods.append(mod)

    opened_safetensors: set[str] = set()

    def _advise_dontneed(path: str | Path) -> None:
        if not hasattr(os, "posix_fadvise") or not hasattr(os, "POSIX_FADV_DONTNEED"):
            return
        try:
            fd = os.open(str(path), os.O_RDONLY)
        except OSError:
            return
        try:
            os.posix_fadvise(fd, 0, 0, os.POSIX_FADV_DONTNEED)
        except OSError:
            pass
        finally:
            os.close(fd)

    mu_mod = sys.modules.get("transformers.modeling_utils")
    if mu_mod is not None and hasattr(mu_mod, "safe_open"):
        orig_safe_open = getattr(mu_mod, "safe_open")

        def _pread_safe_open(filename, framework="pt", device="cpu", backend=None):
            if str(filename).endswith(".safetensors"):
                opened_safetensors.add(str(filename))
            if backend == "mmap" and str(device) == "cpu":
                backend = "pread"
            if backend is not None:
                return orig_safe_open(filename, framework=framework, device=device, backend=backend)
            return orig_safe_open(filename, framework=framework, device=device)

        patched.append((mu_mod, "safe_open", orig_safe_open))
        setattr(mu_mod, "safe_open", _pread_safe_open)

    if mu_mod is not None and hasattr(mu_mod, "accelerate_dispatch"):
        import torch

        orig_dispatch = getattr(mu_mod, "accelerate_dispatch")

        def _dispatch_preserving_cpu_ngram(
            model: Any,
            hf_quantizer: Any,
            device_map: Any,
            offload_folder: Any,
            offload_index: Any,
            offload_buffers: Any,
        ):
            stashed: list[tuple[Any, Any]] = []
            if isinstance(device_map, dict) and any(
                v == "cpu" for k, v in device_map.items() if "ngram_embedding" in str(k)
            ):
                for mod_name, mod in model.named_modules():
                    if mod_name == "ngram_embedding" or mod_name.endswith(".ngram_embedding"):
                        w = mod._parameters.get("weight")
                        if w is not None and getattr(w, "device", None) is not None and w.device.type == "cpu":
                            stashed.append((mod, w))
                            mod._parameters["weight"] = torch.nn.Parameter(
                                torch.empty(0, dtype=w.dtype, device="cpu"),
                                requires_grad=False,
                            )
            try:
                res = orig_dispatch(model, hf_quantizer, device_map, offload_folder, offload_index, offload_buffers)
            finally:
                if stashed:
                    try:
                        from accelerate.hooks import remove_hook_from_module
                    except Exception:
                        remove_hook_from_module = None
                    for mod, orig_w in stashed:
                        if remove_hook_from_module is not None:
                            remove_hook_from_module(mod, recurse=True)
                        mod._parameters["weight"] = orig_w
            return res

        patched.append((mu_mod, "accelerate_dispatch", orig_dispatch))
        setattr(mu_mod, "accelerate_dispatch", _dispatch_preserving_cpu_ngram)

    core_mod = sys.modules.get("transformers.core_model_loading")
    if mods and core_mod is not None and hasattr(core_mod, "set_param_for_module"):
        import torch

        orig_fn = getattr(mods[0], "convert_and_load_state_dict_in_model")
        orig_set_param = getattr(core_mod, "set_param_for_module")
        shard_re = re.compile(r"^(.*)\.ngram_embedding\.shard_(\d+)\.weight$")
        trim_counter = [0]

        def _trimming_set_param(*args, **kwargs):
            res = orig_set_param(*args, **kwargs)
            trim_counter[0] += 1
            if malloc_trim is not None and trim_counter[0] % 32 == 0:
                malloc_trim(0)
            return res

        patched.append((core_mod, "set_param_for_module", orig_set_param))
        setattr(core_mod, "set_param_for_module", _trimming_set_param)

        def _streaming_convert_and_load(
            model: Any,
            state_dict: dict[str, Any],
            load_config: Any,
            disk_offload_index: dict | None = None,
        ):
            grouped: dict[str, list[tuple[int, str, Any]]] = {}
            for k in list(state_dict.keys()):
                m = shard_re.match(k)
                if m:
                    prefix, shard_idx = m.group(1), int(m.group(2))
                    grouped.setdefault(prefix, []).append((shard_idx, k, state_dict.pop(k)))

            loading_info, disk_offload_index = orig_fn(
                model=model,
                state_dict=state_dict,
                load_config=load_config,
                disk_offload_index=disk_offload_index,
            )

            if grouped:
                offload_dir.mkdir(parents=True, exist_ok=True)
                target_dtype = getattr(load_config, "dtype", None) or torch.bfloat16
                hf_quantizer = getattr(load_config, "hf_quantizer", None)
                for p_idx, (prefix, entries) in enumerate(sorted(grouped.items())):
                    entries.sort(key=lambda item: item[0])
                    cand_key = f"{prefix}.ngram_embedding.weight"
                    if cand_key not in loading_info.missing_keys:
                        matches = [mk for mk in loading_info.missing_keys if mk.endswith(".ngram_embedding.weight")]
                        if len(matches) == 1:
                            cand_key = matches[0]
                    shapes = [
                        tuple(t.get_shape()) if hasattr(t, "get_shape") else tuple(t.shape)
                        for _, _, t in entries
                    ]
                    total_rows = sum(s[0] for s in shapes)
                    cols = shapes[0][1]
                    mmap_path = offload_dir / f"ngram_{os.getpid()}_{p_idx}.mmap"
                    mmap_path.unlink(missing_ok=True)
                    atexit.register(lambda p=mmap_path: p.unlink(missing_ok=True))
                    mmap_flat = torch.from_file(
                        str(mmap_path),
                        shared=True,
                        size=total_rows * cols,
                        dtype=target_dtype,
                    )
                    mmap_tensor = mmap_flat.view(total_rows, cols)
                    row_offset = 0
                    for idx, (_, orig_k, shard_ref) in enumerate(entries):
                        shard_tensor = shard_ref if isinstance(shard_ref, torch.Tensor) else shard_ref[...]
                        rows = int(shard_tensor.shape[0])
                        t_cast = shard_tensor.to(dtype=target_dtype) if shard_tensor.dtype != target_dtype else shard_tensor
                        mmap_tensor[row_offset : row_offset + rows].copy_(t_cast)
                        row_offset += rows
                        entries[idx] = (idx, orig_k, None)
                        del t_cast, shard_tensor, shard_ref
                        if malloc_trim is not None and (idx + 1) % 16 == 0:
                            malloc_trim(0)
                    param = torch.nn.Parameter(mmap_tensor, requires_grad=False)
                    orig_set_param(model, cand_key, param, loading_info, hf_quantizer)
                    _advise_dontneed(mmap_path)
                    gc.collect()
                    if malloc_trim is not None:
                        malloc_trim(0)
                    print(
                        f"[PLE-MMAP] Streamed {len(entries)} shards -> {cand_key} ({total_rows}x{cols}, {target_dtype})",
                        flush=True,
                    )

            for sf_path in opened_safetensors:
                _advise_dontneed(sf_path)
            if malloc_trim is not None:
                malloc_trim(0)
            return loading_info, disk_offload_index

        for mod in mods:
            patched.append((mod, "convert_and_load_state_dict_in_model", getattr(mod, "convert_and_load_state_dict_in_model")))
            setattr(mod, "convert_and_load_state_dict_in_model", _streaming_convert_and_load)

    try:
        yield
    finally:
        for mod, attr, orig in patched:
            setattr(mod, attr, orig)
        if orig_async_env is None:
            os.environ.pop("HF_DEACTIVATE_ASYNC_LOAD", None)
        else:
            os.environ["HF_DEACTIVATE_ASYNC_LOAD"] = orig_async_env


def _select_loaders(cfg: Any, transformers_mod: Any) -> list[Any]:
    arch_loaders: list[Any] = []
    arch_names = list(getattr(cfg, "architectures", None) or [])
    for arch in arch_names:
        cls = getattr(transformers_mod, arch, None)
        if cls is not None and cls not in arch_loaders:
            arch_loaders.append(cls)

    is_vlm = getattr(cfg, "vision_config", None) is not None or any(
        ("ConditionalGeneration" in a or "Vision" in a or "ImageText" in a) for a in arch_names
    )
    auto_names = (
        ("AutoModelForImageTextToText", "AutoModelForVision2Seq", "AutoModelForCausalLM")
        if is_vlm
        else ("AutoModelForCausalLM", "AutoModelForImageTextToText", "AutoModelForVision2Seq")
    )
    loaders = list(arch_loaders)
    for name in auto_names:
        cls = getattr(transformers_mod, name, None)
        if cls is not None and cls not in loaders:
            loaders.append(cls)
    return loaders


def load_bf16_model(
    model_id: str,
    revision: str | None,
    attn_implementation: str,
    trust_remote_code: bool,
    offload_dir: Path,
    gpu_headroom_gb: float | None = None,
):
    import torch
    import transformers

    cfg = transformers.AutoConfig.from_pretrained(
        model_id,
        revision=revision,
        trust_remote_code=trust_remote_code,
    )
    max_memory, first_usable_gib = build_max_memory(gpu_headroom_gb)
    device_count = torch.cuda.device_count() if torch.cuda.is_available() else 0
    offload_dir.mkdir(parents=True, exist_ok=True)

    base_kwargs: dict[str, Any] = {
        "revision": revision,
        "torch_dtype": torch.bfloat16,
        "trust_remote_code": trust_remote_code,
        "low_cpu_mem_usage": True,
        "offload_folder": str(offload_dir),
    }
    if attn_implementation != "auto":
        base_kwargs["attn_implementation"] = attn_implementation

    last_err_msg: str | None = None
    for loader in _select_loaders(cfg, transformers):
        kwargs = dict(base_kwargs)
        ple_dmap = _build_ple_offload_device_map(cfg, loader, first_usable_gib, device_count)
        if ple_dmap is None:
            ple_dmap = _build_multi_gpu_ple_device_map(cfg, loader, device_count)
        if ple_dmap is not None:
            kwargs["device_map"] = ple_dmap
        else:
            kwargs["device_map"] = "auto"
            if max_memory is not None:
                kwargs["max_memory"] = max_memory
        print(f"[LOAD] loader={loader.__name__} device_map={kwargs['device_map']}", flush=True)
        model = None
        try:
            with _guard_caching_allocator_warmup(), _guard_streaming_ngram_load(offload_dir):
                model = loader.from_pretrained(model_id, **kwargs)
            model.eval()
            return model, cfg
        except Exception as exc:  # noqa: BLE001
            last_err_msg = f"{loader.__name__}: {type(exc).__name__}: {exc}"
            print(f"[LOAD-FAIL] {last_err_msg}", flush=True)
            del model
            gc.collect()
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
    raise RuntimeError(f"Failed to load {model_id} (rev={revision}): {last_err_msg}")


def run_generation(args: argparse.Namespace) -> None:
    import numpy as np
    import torch
    from safetensors.torch import save_file

    t0 = time.monotonic()
    cases_path = Path(args.cases_file)
    if not cases_path.is_file():
        raise FileNotFoundError(f"Cases file not found: {cases_path}")

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    offload_dir = Path(args.offload_dir) if args.offload_dir else (out_dir / ".hf_offload")

    model, cfg = load_bf16_model(
        args.model_id,
        args.revision,
        args.attn_implementation,
        args.trust_remote_code,
        offload_dir=offload_dir,
        gpu_headroom_gb=args.gpu_headroom_gb,
    )
    vocab_size = get_vocab_size(cfg)

    raw_doc = json.loads(cases_path.read_text(encoding="utf-8"))
    raw_cases = raw_doc.get("cases", raw_doc) if isinstance(raw_doc, dict) else raw_doc
    if not isinstance(raw_cases, list) or not raw_cases:
        raise ValueError(f"No cases found in {cases_path}")

    # Copy cases.json cleanly into out_dir
    out_cases_path = out_dir / "cases.json"
    if cases_path.resolve() != out_cases_path.resolve():
        out_cases_path.write_bytes(cases_path.read_bytes())

    save_dtype_map = {
        "float32": torch.float32,
        "bfloat16": torch.bfloat16,
        "float16": torch.float16,
    }
    target_torch_dtype = save_dtype_map[args.save_dtype]
    try:
        emb_weight = model.get_input_embeddings().weight
        first_device = emb_weight.device if emb_weight.device.type != "meta" else next(model.parameters()).device
    except Exception:
        first_device = next(model.parameters()).device

    manifest_cases: list[dict[str, Any]] = []
    safetensors_tensors: dict[str, torch.Tensor] = {}
    total_positions = 0

    for item in raw_cases:
        cid = str(item["id"])
        ids = [int(t) for t in item["token_ids"]]
        if not ids or min(ids) < 0 or max(ids) >= vocab_size:
            raise ValueError(f"{cid}: invalid token IDs for vocab_size={vocab_size}")
        input_ids = torch.tensor([ids], dtype=torch.long, device=first_device)
        with torch.inference_mode():
            outputs = model(input_ids=input_ids, use_cache=False, return_dict=True)
            logits = outputs.logits[0].detach()

        if logits.ndim != 2 or logits.shape[0] != len(ids) or logits.shape[1] < vocab_size:
            raise ValueError(f"{cid}: unexpected logits shape {tuple(logits.shape)}")

        logits_f32 = logits.to(dtype=torch.float32, device="cpu")
        if int((~torch.isfinite(logits_f32)).sum().item()) != 0:
            raise ValueError(f"{cid}: non-finite logits detected")

        next_acc = (
            float((logits_f32[:-1].argmax(dim=-1).numpy() == np.asarray(ids[1:], dtype=np.int64)).mean())
            if len(ids) > 1
            else None
        )
        logits_out = logits.to(dtype=target_torch_dtype, device="cpu").contiguous()
        safetensors_tensors[cid] = logits_out
        manifest_cases.append(
            {
                "id": cid,
                "token_count": len(ids),
                "input_token_ids_sha256": sha256_token_ids_json(ids),
                "positions": list(range(len(ids))),
                "shape": [int(logits_out.shape[0]), int(logits_out.shape[1])],
                "dtype": args.save_dtype,
                "layout": "row-major",
                "nonfinite_count": 0,
                "next_token_top1_accuracy": next_acc,
                "logits_file": "logits.safetensors",
                "tensor_key": cid,
            }
        )
        total_positions += len(ids)
        print(f"[OK] {cid}: shape={manifest_cases[-1]['shape']} next_tok_acc={next_acc:.4f}", flush=True)
        del input_ids, outputs, logits, logits_f32, logits_out
        if torch.cuda.is_available() and len(ids) > 2048:
            torch.cuda.empty_cache()

    packed_path = out_dir / "logits.safetensors"
    save_file(safetensors_tensors, str(packed_path))
    packed_size = packed_path.stat().st_size
    packed_sha = sha256_file(packed_path)
    for entry in manifest_cases:
        entry["packed_file_size_bytes"] = packed_size
        entry["packed_file_sha256"] = packed_sha

    manifest = {
        "schema": "shelf-bf16-reference-logits-v1",
        "engine": "transformers",
        "model_id": args.model_id,
        "revision": args.revision,
        "architectures": getattr(cfg, "architectures", None),
        "model_type": getattr(cfg, "model_type", None),
        "vocab_size": vocab_size,
        "compute_dtype": "bfloat16",
        "saved_dtype": args.save_dtype,
        "format": "safetensors",
        "attn_implementation": args.attn_implementation,
        "use_cache": False,
        "cases_file": "cases.json",
        "cases_sha256": sha256_file(out_cases_path),
        "total_positions": total_positions,
        "cases": manifest_cases,
    }
    (out_dir / "manifest.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False, allow_nan=False) + "\n",
        encoding="utf-8",
    )
    elapsed = round(time.monotonic() - t0, 2)
    print(f"[DONE] {out_dir}: {len(manifest_cases)} cases, {total_positions} positions, {packed_size} bytes ({elapsed}s)")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--model-id", default=DEFAULT_MODEL_ID, help=f"HuggingFace model ID (default: {DEFAULT_MODEL_ID})")
    p.add_argument("--revision", default=DEFAULT_REVISION, help=f"Pinned HF commit SHA (default: {DEFAULT_REVISION})")
    p.add_argument(
        "--cases-file",
        default=str(DEFAULT_CASES_FILE),
        help="Path to cases.json (default: sibling repro/cases.json)",
    )
    p.add_argument("--out-dir", required=True, help="Output directory for logits.safetensors, manifest.json, cases.json")
    p.add_argument(
        "--save-dtype",
        choices=["bfloat16", "float32", "float16"],
        default="bfloat16",
        help="Saved logits dtype inside logits.safetensors (default: bfloat16)",
    )
    p.add_argument(
        "--attn-implementation",
        choices=["eager", "sdpa", "flash_attention_2", "auto"],
        default="eager",
        help="Attention implementation (default: eager)",
    )
    p.add_argument(
        "--offload-dir",
        default=None,
        help="Directory for temporary CPU/mmap offload files (default: <out-dir>/.hf_offload)",
    )
    p.add_argument(
        "--gpu-headroom-gb",
        type=float,
        default=None,
        help="Optional VRAM headroom (GiB) reserved per GPU when using device_map=auto",
    )
    p.add_argument("--trust-remote-code", action="store_true", help="Pass trust_remote_code=True to transformers")
    return p


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    run_generation(args)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
