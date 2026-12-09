#!/usr/bin/env python3
"""Rigorous Model-Agnostic BF16 Noise Floor Evaluator via Layer-by-Layer Streaming.

Designed to scale to 180B/250B+ models on a single 32 GiB GPU:
  1. Loads `embed_tokens` once and pre-gathers ONLY the unique PLE n-gram rows
     referenced by `cases.json` (streaming one shard at a time, never materializing
     the full 41 GiB n-gram table in RAM).
  2. Iterates layer `l = 0 .. num_hidden_layers - 1`:
       - Loads ONLY layer `l`'s BF16 weights from disk onto 1 GPU.
       - Runs all BF16 variants (`BF16_full_eager`, `BF16_full_sdpa`, `BF16_chunk256`,
         `BF16_chunk2048`) on that layer.
       - Casts layer `l` to strict FP32 (`allow_tf32=False`) and runs `FP32_strict`.
       - Records per-layer MoE top-k router flip rates, QSA indexer top-k flip rates,
         and hidden-state cosine / relative L2 divergence.
       - Frees layer `l` and clears GPU cache before loading `l + 1`.
  3. Loads `hyper_connection_mixer` (or final `norm`) + `lm_head` once and computes
     exact FP64 KLD (both directions), Top-1 agreement, Top-5 overlap, PPL delta,
     and max abs logit delta across all ordered pairs of variants, including the
     existing saved BF16 reference (`logits.safetensors`).
"""

from __future__ import annotations

import argparse
import collections
import contextlib
import gc
import hashlib
import json
import math
import os
import re
import sys
import time
from pathlib import Path
from typing import Any

np: Any = None
torch: Any = None
safe_open: Any = None
nn: Any = None


def _ensure_ml_imports() -> None:
    global np, torch, safe_open, nn
    if torch is not None:
        return
    import numpy as _np
    import torch as _torch
    from safetensors import safe_open as _safe_open
    from torch import nn as _nn

    np = _np
    torch = _torch
    safe_open = _safe_open
    nn = _nn


ALL_VARIANTS = [
    "FP32_strict",
    "BF16_full_eager",
    "BF16_full_sdpa",
    "BF16_chunk256",
    "BF16_chunk2048",
]

DIAG_PAIRS = [
    ("FP32_strict", "BF16_full_eager"),
    ("BF16_full_eager", "BF16_full_sdpa"),
    ("BF16_full_eager", "BF16_chunk256"),
    ("BF16_full_eager", "BF16_chunk2048"),
    ("FP32_strict", "BF16_chunk256"),
]


def make_compact_ngram_embedding(unique_ids: Any, compact_weight: Any) -> Any:
    """Build an exact drop-in nn.Module replacement holding only unique queried rows."""
    _ensure_ml_imports()

    class CompactNGramEmbedding(nn.Module):
        def __init__(self, u_ids: Any, c_weight: Any):
            super().__init__()
            self.register_buffer("unique_ids", u_ids.to(torch.long).contiguous())
            self.weight = nn.Parameter(c_weight.contiguous(), requires_grad=False)

        def forward(self, indices: Any) -> Any:
            flat = indices.reshape(-1).to(self.unique_ids.device, dtype=torch.long)
            pos = torch.searchsorted(self.unique_ids, flat)
            if __debug__:
                if int((pos >= self.unique_ids.numel()).sum().item()) != 0:
                    raise RuntimeError("CompactNGramEmbedding: out-of-range index")
                if not bool(torch.equal(self.unique_ids[pos], flat)):
                    raise RuntimeError("CompactNGramEmbedding: missing n-gram row")
            out = self.weight.index_select(0, pos)
            return out.reshape(*indices.shape, self.weight.shape[-1])

    return CompactNGramEmbedding(unique_ids, compact_weight)


class ShardIndex:
    """On-demand safetensors loader with explicit handle cleanup."""

    def __init__(self, model_dir: Path):
        self.model_dir = model_dir
        idx_path = model_dir / "model.safetensors.index.json"
        if not idx_path.is_file():
            raise FileNotFoundError(f"Missing {idx_path}")
        self.weight_map: dict[str, str] = json.loads(idx_path.read_text(encoding="utf-8"))["weight_map"]

    def load_keys(self, keys: list[str]) -> dict[str, torch.Tensor]:
        by_file: dict[str, list[str]] = collections.defaultdict(list)
        for k in keys:
            if k not in self.weight_map:
                raise KeyError(f"Key not found in weight_map: {k}")
            by_file[self.weight_map[k]].append(k)
        out: dict[str, torch.Tensor] = {}
        for fname, fkeys in sorted(by_file.items()):
            fpath = self.model_dir / fname
            with safe_open(str(fpath), framework="pt", device="cpu") as f:
                for k in fkeys:
                    out[k] = f.get_tensor(k)
        return out

    def keys_with_prefix(self, prefix: str, exclude_substr: str | None = None) -> list[str]:
        res = []
        for k in self.weight_map:
            if k.startswith(prefix):
                if exclude_substr is not None and exclude_substr in k:
                    continue
                res.append(k)
        return sorted(res)


def probe_sdpa_backends(device: torch.device) -> dict[str, Any]:
    """Probe which ROCm PyTorch SDPA backends work for QSA's 4D bool attn_mask."""
    from torch.nn.attention import SDPBackend, sdpa_kernel

    info: dict[str, Any] = {
        "torch_version": torch.__version__,
        "hip_version": getattr(torch.version, "hip", None),
        "device_name": torch.cuda.get_device_name(device),
        "flash_sdp_enabled": torch.backends.cuda.flash_sdp_enabled(),
        "mem_efficient_sdp_enabled": torch.backends.cuda.mem_efficient_sdp_enabled(),
        "math_sdp_enabled": torch.backends.cuda.math_sdp_enabled(),
        "cudnn_sdp_enabled": torch.backends.cuda.cudnn_sdp_enabled(),
        "qsa_4d_bool_mask_bf16_support": {},
    }

    q = torch.randn(1, 16, 128, 256, device=device, dtype=torch.bfloat16)
    k = torch.randn(1, 16, 128, 256, device=device, dtype=torch.bfloat16)
    v = torch.randn(1, 16, 128, 256, device=device, dtype=torch.bfloat16)
    mask = torch.tril(torch.ones(1, 1, 128, 128, device=device, dtype=torch.bool))

    outputs: dict[str, torch.Tensor] = {}
    for name, backend in [
        ("FLASH_ATTENTION", SDPBackend.FLASH_ATTENTION),
        ("EFFICIENT_ATTENTION", SDPBackend.EFFICIENT_ATTENTION),
        ("MATH", SDPBackend.MATH),
        ("CUDNN_ATTENTION", SDPBackend.CUDNN_ATTENTION),
    ]:
        try:
            with sdpa_kernel(backend):
                out = torch.nn.functional.scaled_dot_product_attention(q, k, v, attn_mask=mask, is_causal=False)
            torch.cuda.synchronize(device)
            outputs[name] = out
            info["qsa_4d_bool_mask_bf16_support"][name] = "ok"
        except Exception as exc:  # noqa: BLE001
            info["qsa_4d_bool_mask_bf16_support"][name] = f"unsupported: {type(exc).__name__}: {str(exc)[:140]}"

    # Default SDPA output comparison against each working backend
    default_out = torch.nn.functional.scaled_dot_product_attention(q, k, v, attn_mask=mask, is_causal=False)
    torch.cuda.synchronize(device)
    diffs = {}
    for name, out in outputs.items():
        max_d = float((default_out.float() - out.float()).abs().max().item())
        diffs[name] = max_d
    info["default_sdpa_max_abs_diff_vs_backend"] = diffs

    # Also compare default SDPA vs eager (matmul + fp32 softmax + matmul)
    eager_w = torch.matmul(q, k.transpose(2, 3)) * (256 ** -0.5)
    eager_mask = torch.where(mask, torch.zeros((), device=device, dtype=torch.bfloat16), torch.finfo(torch.bfloat16).min)
    eager_w = torch.nn.functional.softmax(eager_w + eager_mask, dim=-1, dtype=torch.float32).to(torch.bfloat16)
    eager_out = torch.matmul(eager_w, v)
    info["default_sdpa_max_abs_diff_vs_eager"] = float((default_out.float() - eager_out.float()).abs().max().item())

    del q, k, v, mask, outputs, default_out, eager_w, eager_mask, eager_out
    torch.cuda.empty_cache()
    return info


def pregather_ple_compact(
    shard_index: ShardIndex,
    text_cfg: Any,
    layer_idx: int,
    ple_layer_index: int,
    cases_token_ids: dict[str, list[int]],
) -> tuple[torch.Tensor, torch.Tensor]:
    """Stream PLE ngram shards once and collect ONLY unique rows needed by cases_token_ids."""
    from transformers.models.qwen4_moe.modeling_qwen4_moe import Qwen4MoeTextNGramEmbedding

    t0 = time.monotonic()
    # Instantiate lightweight metadata on meta device to avoid 41 GiB allocation!
    with torch.device("meta"):
        tmp_ngram = Qwen4MoeTextNGramEmbedding(text_cfg, text_cfg.ple_embed_dim, layer_idx, ple_layer_index)

    prefix = f"model.language_model.layers.{layer_idx}.ple.ple_embedding."
    meta_tensors = shard_index.load_keys([
        prefix + "layer_multipliers",
        prefix + "ngram_heads_offsets",
        prefix + "ngram_heads_vocab_sizes",
    ])
    layer_multipliers = meta_tensors[prefix + "layer_multipliers"].to(torch.long)
    head_offsets = meta_tensors[prefix + "ngram_heads_offsets"].to(torch.long)
    head_vocab_sizes = meta_tensors[prefix + "ngram_heads_vocab_sizes"].to(torch.long)

    # Replicate exact Qwen4MoeTextNGramEmbedding hash logic on CPU to find all needed row IDs
    eos_token_id = text_cfg.eos_token_id[0] if isinstance(text_cfg.eos_token_id, list) else text_cfg.eos_token_id
    ngram_size = text_cfg.ngram_size
    context_len = ngram_size - 1
    heads_per_ngram = text_cfg.heads_per_ngram

    def _shift_right_ignore_eos(token_ids: torch.Tensor, shift: int) -> torch.Tensor:
        if shift == 0:
            return token_ids
        bsz, seq_len = token_ids.shape
        positions = torch.arange(seq_len, dtype=torch.long)
        eos_positions = torch.where(token_ids == eos_token_id, positions, -1)
        prev_eos_inc = torch.cummax(eos_positions, dim=1).values
        prev_eos = torch.cat([eos_positions.new_full((bsz, 1), -1), prev_eos_inc[:, :-1]], dim=1)
        seg_start = prev_eos + 1
        pos_in_seg = positions.unsqueeze(0) - seg_start
        src_pos = positions - shift
        gather_pos = src_pos.clamp_min(0).unsqueeze(0).expand(bsz, -1)
        shifted = token_ids.gather(dim=1, index=gather_pos)
        valid = (pos_in_seg >= shift) & (src_pos.unsqueeze(0) >= 0)
        return torch.where(valid, shifted, token_ids.new_full((), eos_token_id))

    all_ids_list: list[torch.Tensor] = []
    for cid, ids in cases_token_ids.items():
        inp = torch.tensor([ids], dtype=torch.long)
        prev_ctx = inp.new_full((1, context_len), eos_token_id)
        hist = torch.cat([prev_ctx, inp], dim=-1)
        shifted = [_shift_right_ignore_eos(hist, s) for s in range(ngram_size)]
        blocks = []
        for ngram in range(2, ngram_size + 1):
            s_idx = (ngram - 2) * heads_per_ngram
            e_idx = s_idx + heads_per_ngram
            mixed = shifted[0] * layer_multipliers[0]
            for pos in range(1, ngram):
                mixed = torch.bitwise_xor(mixed, shifted[pos] * layer_multipliers[pos])
            hvs = head_vocab_sizes[s_idx:e_idx]
            hof = head_offsets[s_idx:e_idx]
            nids = torch.remainder(mixed.unsqueeze(-1), hvs.view(1, 1, -1))
            blocks.append(nids + hof.view(1, 1, -1))
        ngram_ids = torch.cat(blocks, dim=-1)[:, -len(ids):]
        all_ids_list.append(ngram_ids.reshape(-1))

    unique_ids = torch.unique(torch.cat(all_ids_list, dim=0), sorted=True)
    num_unique = int(unique_ids.numel())
    print(f"[PLE] Unique n-gram rows across all cases: {num_unique:,} (max_id={int(unique_ids[-1].item()):,})", flush=True)

    # Stream over shard_0 .. shard_127 one shard at a time
    shard_re = re.compile(rf"^{re.escape(prefix)}ngram_embedding\.shard_(\d+)\.weight$")
    shard_entries: list[tuple[int, str, str]] = []
    for k, fname in shard_index.weight_map.items():
        m = shard_re.match(k)
        if m:
            shard_entries.append((int(m.group(1)), k, fname))
    shard_entries.sort(key=lambda x: x[0])
    if not shard_entries:
        raise RuntimeError(f"No PLE ngram shards found for prefix {prefix}")

    # Group by file so each safetensors file is opened once, and advise OS page cache drop
    by_file: dict[str, list[tuple[int, str]]] = collections.defaultdict(list)
    for s_idx, k, fname in shard_entries:
        by_file[fname].append((s_idx, k))

    # First pass over headers only to determine row offsets per shard_idx
    shard_shapes: dict[int, tuple[int, int]] = {}
    for fname, entries in sorted(by_file.items()):
        with safe_open(str(shard_index.model_dir / fname), framework="pt", device="cpu") as f:
            for s_idx, k in entries:
                sl = f.get_slice(k)
                sh = sl.get_shape()
                shard_shapes[s_idx] = (int(sh[0]), int(sh[1]))

    row_offset = 0
    shard_ranges: dict[int, tuple[int, int]] = {}
    embed_dim = shard_shapes[0][1]
    for s_idx, _, _ in shard_entries:
        rows, cols = shard_shapes[s_idx]
        assert cols == embed_dim
        shard_ranges[s_idx] = (row_offset, row_offset + rows)
        row_offset += rows

    compact_weight = torch.empty((num_unique, embed_dim), dtype=torch.bfloat16)
    filled = 0
    for fname, entries in sorted(by_file.items()):
        fpath = shard_index.model_dir / fname
        with safe_open(str(fpath), framework="pt", device="cpu") as f:
            for s_idx, k in sorted(entries):
                lo, hi = shard_ranges[s_idx]
                i0 = int(torch.searchsorted(unique_ids, lo, right=False).item())
                i1 = int(torch.searchsorted(unique_ids, hi, right=False).item())
                if i0 < i1:
                    local_rows = unique_ids[i0:i1] - lo
                    shard_t = f.get_tensor(k)
                    compact_weight[i0:i1].copy_(shard_t.index_select(0, local_rows).to(torch.bfloat16))
                    filled += (i1 - i0)
                    del shard_t
        # Advise kernel to drop file pages to keep host RSS low
        if hasattr(os, "posix_fadvise") and hasattr(os, "POSIX_FADV_DONTNEED"):
            try:
                fd = os.open(str(fpath), os.O_RDONLY)
                try:
                    os.posix_fadvise(fd, 0, 0, os.POSIX_FADV_DONTNEED)
                finally:
                    os.close(fd)
            except OSError:
                pass

    if filled != num_unique:
        raise RuntimeError(f"PLE pregather mismatch: filled={filled} != num_unique={num_unique}")
    print(
        f"[PLE] Pre-gathered {num_unique:,}x{embed_dim} BF16 ({compact_weight.numel()*2 / 1024**2:.1f} MiB) "
        f"from {len(shard_entries)} shards in {time.monotonic() - t0:.1f}s",
        flush=True,
    )
    del tmp_ngram
    return unique_ids, compact_weight


def build_decoder_layer_from_disk(
    text_cfg: Any,
    layer_idx: int,
    shard_index: ShardIndex,
    ple_compact: tuple[torch.Tensor, torch.Tensor] | None,
    device: torch.device,
) -> nn.Module:
    """Instantiate ONLY layer `layer_idx` and load its exact BF16 weights onto `device`."""
    from transformers.models.qwen4_moe.modeling_qwen4_moe import Qwen4MoeTextDecoderLayer

    with torch.device("meta"):
        layer = Qwen4MoeTextDecoderLayer(text_cfg, layer_idx=layer_idx)

    # Replace 41 GiB ngram_embedding on meta with compact table BEFORE loading other keys
    if layer.ple is not None:
        if ple_compact is None:
            raise RuntimeError(f"Layer {layer_idx} has PLE but ple_compact is None")
        u_ids, c_w = ple_compact
        layer.ple.ple_embedding.ngram_embedding = make_compact_ngram_embedding(u_ids.clone(), c_w.clone())

    prefix = f"model.language_model.layers.{layer_idx}."
    keys = shard_index.keys_with_prefix(prefix, exclude_substr="ngram_embedding.shard_")
    raw_sd = shard_index.load_keys(keys)
    local_sd = {k[len(prefix):]: v for k, v in raw_sd.items()}
    if layer.ple is not None:
        local_sd["ple.ple_embedding.ngram_embedding.unique_ids"] = layer.ple.ple_embedding.ngram_embedding.unique_ids
        local_sd["ple.ple_embedding.ngram_embedding.weight"] = layer.ple.ple_embedding.ngram_embedding.weight

    # Materialize parameters & buffers via assign=True directly from loaded tensors
    missing, unexpected = layer.load_state_dict(local_sd, strict=False, assign=True)
    if missing or unexpected:
        raise RuntimeError(f"Layer {layer_idx} load mismatch: missing={missing}, unexpected={unexpected}")

    # Ensure every weight is BF16 (keep integer buffers like layer_multipliers/offsets/unique_ids as int64!)
    for name, param in layer.named_parameters():
        if param.is_floating_point():
            param.data = param.data.to(device=device, dtype=torch.bfloat16)
        else:
            param.data = param.data.to(device=device)
    for name, buf in layer.named_buffers():
        if buf.is_floating_point():
            buf.data = buf.data.to(device=device, dtype=torch.bfloat16)
        else:
            buf.data = buf.data.to(device=device)
    layer.eval()
    return layer


def cast_module_float_dtype(module: nn.Module, dtype: torch.dtype) -> None:
    """In-place cast only floating-point parameters & buffers to `dtype` (preserving int64 buffers)."""
    for param in module.parameters():
        if param.is_floating_point():
            param.data = param.data.to(dtype=dtype)
    for buf in module.buffers():
        if buf.is_floating_point():
            buf.data = buf.data.to(dtype=dtype)


def run_layer_for_case(
    layer: nn.Module,
    layer_idx: int,
    text_cfg: Any,
    h_cpu: torch.Tensor,
    input_ids_cpu: torch.Tensor,
    pos_emb_gpu: tuple[torch.Tensor, torch.Tensor],
    chunk_size: int | None,
    attn_impl: str,
    device: torch.device,
    dtype: torch.dtype,
    capture_qsa_topk: bool = False,
) -> tuple[torch.Tensor, np.ndarray, np.ndarray | None]:
    """Run one layer on one case (full-seq or chunked prefill), capturing router top-8 and optional QSA top-k."""
    from transformers import DynamicCache
    from transformers.masking_utils import create_compression_mask

    if hasattr(layer, "self_attn"):
        layer.self_attn.config._attn_implementation = attn_impl

    router_chunks: list[torch.Tensor] = []
    qsa_chunks: list[torch.Tensor] = []

    def _router_hook(_mod, _inp, out):
        # out = (router_logits, router_scores, router_indices)
        router_chunks.append(out[2].detach().to(device="cpu", dtype=torch.int16))

    def _qsa_hook(_mod, _inp, out):
        # out = topk_indices [1, seq_len, budget + tail]
        qsa_chunks.append(out[0].detach().to(device="cpu", dtype=torch.int32))

    h_router = layer.mlp.gate.register_forward_hook(_router_hook)
    h_qsa = layer.self_attn.indexer.register_forward_hook(_qsa_hook) if (capture_qsa_topk and hasattr(layer, "self_attn")) else None

    seq_len = h_cpu.shape[1]
    cos_full, sin_full = pos_emb_gpu
    is_full_attn = text_cfg.layer_types[layer_idx] != "linear_attention"

    try:
        with torch.inference_mode():
            if chunk_size is None:
                h = h_cpu.to(device=device, dtype=dtype)
                ple_ids = input_ids_cpu.to(device=device) if layer.ple is not None else None
                attn_mask = (
                    create_compression_mask(text_cfg, h, None, cache=None, layer_idx=layer_idx)
                    if is_full_attn
                    else None
                )
                out = layer(
                    h,
                    position_embeddings=(cos_full, sin_full),
                    attention_mask=attn_mask,
                    conv_mask=None,
                    cache=None,
                    ple_input_ids=ple_ids,
                )
                out_cpu = out.detach().to(device="cpu", dtype=dtype)
                del h, ple_ids, attn_mask, out
            else:
                cache = DynamicCache(config=text_cfg)
                out_parts: list[torch.Tensor] = []
                for start in range(0, seq_len, chunk_size):
                    end = min(seq_len, start + chunk_size)
                    h_c = h_cpu[:, start:end, :].to(device=device, dtype=dtype)
                    ple_ids_c = input_ids_cpu[:, start:end].to(device=device) if layer.ple is not None else None
                    pos_c = (cos_full[:, start:end, :], sin_full[:, start:end, :])
                    attn_mask_c = (
                        create_compression_mask(text_cfg, h_c, None, cache=cache, layer_idx=layer_idx)
                        if is_full_attn
                        else None
                    )
                    out_c = layer(
                        h_c,
                        position_embeddings=pos_c,
                        attention_mask=attn_mask_c,
                        conv_mask=None,
                        cache=cache,
                        ple_input_ids=ple_ids_c,
                    )
                    out_parts.append(out_c.detach().to(device="cpu", dtype=dtype))
                    del h_c, ple_ids_c, attn_mask_c, out_c
                del cache
                out_cpu = torch.cat(out_parts, dim=1)
                del out_parts
    finally:
        h_router.remove()
        if h_qsa is not None:
            h_qsa.remove()

    router_idx = torch.cat(router_chunks, dim=0).numpy()  # [seq_len, top_k]
    qsa_idx = torch.cat(qsa_chunks, dim=0).numpy() if qsa_chunks else None
    return out_cpu, router_idx, qsa_idx


def compute_router_stats(idx_a: np.ndarray, idx_b: np.ndarray) -> dict[str, float]:
    """Compare two [N, K] router expert-index arrays (order-invariant set & rank-1)."""
    n, k = idx_a.shape
    sa = np.sort(idx_a, axis=1)
    sb = np.sort(idx_b, axis=1)
    exact_set_eq = np.all(sa == sb, axis=1)
    any_flip = 1.0 - float(np.mean(exact_set_eq))
    top1_flip = float(np.mean(idx_a[:, 0] != idx_b[:, 0]))
    # Compute exact overlap count per row vectorized via broadcasting [N, K, 1] == [N, 1, K]
    matches = (idx_a[:, :, None] == idx_b[:, None, :]).any(axis=2).sum(axis=1)
    mean_diff_experts = float(np.mean(k - matches))
    return {
        "any_expert_flip_rate": any_flip,
        "mean_differing_experts": mean_diff_experts,
        "top1_expert_flip_rate": top1_flip,
    }


def compute_hidden_div(h_a: torch.Tensor, h_b: torch.Tensor) -> dict[str, float]:
    """Compare two [1, L, D] hidden state tensors on CPU in FP32."""
    a = h_a[0].to(torch.float32)
    b = h_b[0].to(torch.float32)
    diff = a - b
    norm_a = torch.linalg.vector_norm(a, dim=-1).clamp_min(1e-12)
    norm_b = torch.linalg.vector_norm(b, dim=-1).clamp_min(1e-12)
    norm_d = torch.linalg.vector_norm(diff, dim=-1)
    cos = (a * b).sum(dim=-1) / (norm_a * norm_b)
    rel_l2 = norm_d / norm_a
    return {
        "mean_cosine_sim": float(cos.mean().item()),
        "mean_one_minus_cos": float((1.0 - cos).mean().item()),
        "mean_rel_l2": float(rel_l2.mean().item()),
        "max_abs_diff": float(diff.abs().max().item()),
    }


def compute_qsa_flip_stats(qsa_a: np.ndarray, qsa_b: np.ndarray, min_pos: int = 2048) -> dict[str, float] | None:
    """Compare QSA top-k indices for positions >= min_pos (where sparse selection is active)."""
    if qsa_a.shape[0] <= min_pos:
        return None
    a = qsa_a[min_pos:]
    b = qsa_b[min_pos:]
    n = a.shape[0]
    exact_match = 0
    jaccard_sum = 0.0
    # Sample or compute all rows (L~8260 -> ~6200 rows; fast with numpy sort)
    sa = np.sort(a, axis=1)
    sb = np.sort(b, axis=1)
    exact_eq = np.all(sa == sb, axis=1)
    exact_match = int(exact_eq.sum())
    # For non-equal rows, compute exact overlap fraction
    for i in range(n):
        if exact_eq[i]:
            jaccard_sum += 1.0
        else:
            va = sa[i]
            vb = sb[i]
            va = va[va >= 0]
            vb = vb[vb >= 0]
            inter = np.intersect1d(va, vb, assume_unique=False).size
            union = va.size + vb.size - inter
            jaccard_sum += (inter / union) if union > 0 else 1.0
    return {
        "positions": n,
        "any_topk_flip_rate": 1.0 - (exact_match / n),
        "mean_jaccard": jaccard_sum / n,
    }


def summarize_pair_stats(
    case_entries: list[dict[str, Any]],
    all_kls: np.ndarray,
    all_tops: np.ndarray,
    all_top5: np.ndarray,
    ref_nlls: np.ndarray,
    cand_nlls: np.ndarray,
    max_abs_delta: float,
) -> dict[str, Any]:
    ref_ppl = float(np.exp(np.mean(ref_nlls)))
    cand_ppl = float(np.exp(np.mean(cand_nlls)))
    ppl_delta_pct = (cand_ppl - ref_ppl) / ref_ppl * 100.0 if ref_ppl > 0.0 else 0.0
    return {
        "num_cases": len(case_entries),
        "positions": int(all_kls.size),
        "mean_kld": float(np.mean(all_kls)),
        "median_kld": float(np.median(all_kls)),
        "macro_kld": float(np.mean([c["mean_kld"] for c in case_entries])),
        "p95_kld": float(np.quantile(all_kls, 0.95)),
        "p99_kld": float(np.quantile(all_kls, 0.99)),
        "max_kld": float(np.max(all_kls)),
        "top1_agreement": float(np.mean(all_tops)),
        "top5_overlap": float(np.mean(all_top5)),
        "ppl_positions": int(cand_nlls.size),
        "reference_ppl": ref_ppl,
        "candidate_ppl": cand_ppl,
        "ppl_delta_pct": float(ppl_delta_pct),
        "max_abs_delta": float(max_abs_delta),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model-dir", type=Path, required=True, help="Local HF BF16 checkpoint directory")
    parser.add_argument("--ref-dir", type=Path, required=True, help="Existing BF16 reference dir (cases.json, logits.safetensors)")
    parser.add_argument("--vocab-file", type=Path, required=True, help="valid_token_ids JSON (248,077 tokens)")
    parser.add_argument("--output", type=Path, required=True, help="Output JSON path")
    parser.add_argument("--variants", nargs="+", default=ALL_VARIANTS, choices=ALL_VARIANTS)
    parser.add_argument("--device", type=int, default=0)
    parser.add_argument("--logit-chunk", type=int, default=256, help="Positions per chunk for FP64 KLD on GPU")
    args = parser.parse_args()
    _ensure_ml_imports()

    t_start = time.monotonic()

    # Disable TF32 globally so FP32_strict is exact IEEE-754 FP32
    torch.backends.cuda.matmul.allow_tf32 = False
    torch.backends.cudnn.allow_tf32 = False
    torch.set_float32_matmul_precision("highest")

    device = torch.device(f"cuda:{args.device}" if torch.cuda.is_available() else "cpu")
    print(f"[INIT] device={device} ({torch.cuda.get_device_name(device)}) variants={args.variants}", flush=True)

    sdpa_probe = probe_sdpa_backends(device)
    print(f"[SDPA-PROBE] {json.dumps(sdpa_probe, indent=2)}", flush=True)

    import transformers
    from transformers import AutoConfig
    from transformers.models.qwen4_moe.modeling_qwen4_moe import Qwen4MoeTextGatedResidual, Qwen4MoeTextRotaryEmbedding

    cfg = AutoConfig.from_pretrained(str(args.model_dir))
    text_cfg = getattr(cfg, "text_config", cfg)
    num_layers = int(text_cfg.num_hidden_layers)
    hc_count = int(text_cfg.hc_count)
    ple_layer_ids = [int(x) - 1 for x in (getattr(text_cfg, "ple_layer_ids", None) or [])]

    cases_doc = json.loads((args.ref_dir / "cases.json").read_text(encoding="utf-8"))
    ref_manifest = json.loads((args.ref_dir / "manifest.json").read_text(encoding="utf-8"))
    ref_cases_meta = {c["id"]: c for c in ref_manifest["cases"]}
    vocab = np.asarray(json.loads(args.vocab_file.read_text(encoding="utf-8"))["valid_token_ids"], dtype=np.int64)
    vocab_t_cpu = torch.from_numpy(vocab)
    vocab_t_gpu = vocab_t_cpu.to(device=device)

    case_order: list[str] = []
    cases_token_ids: dict[str, list[int]] = {}
    cases_input_ids_cpu: dict[str, torch.Tensor] = {}
    total_positions = 0
    for c in cases_doc["cases"]:
        cid = str(c["id"])
        ids = [int(t) for t in c["token_ids"]]
        case_order.append(cid)
        cases_token_ids[cid] = ids
        cases_input_ids_cpu[cid] = torch.tensor([ids], dtype=torch.long)
        total_positions += len(ids)
    print(f"[CASES] {len(case_order)} cases, {total_positions:,} total positions, valid_vocab={len(vocab):,}", flush=True)

    shard_index = ShardIndex(args.model_dir)

    # Step 1: Load embed_tokens once and compute initial hidden states [1, L, hc_count * hidden_size]
    emb_w = shard_index.load_keys(["model.language_model.embed_tokens.weight"])["model.language_model.embed_tokens.weight"]
    hidden_states: dict[str, dict[str, torch.Tensor]] = {v: {} for v in args.variants}
    for cid in case_order:
        inp = cases_input_ids_cpu[cid]
        emb_bf16 = torch.nn.functional.embedding(inp, emb_w.to(torch.bfloat16))
        h_bf16 = emb_bf16.repeat(1, 1, hc_count).contiguous()
        h_fp32 = emb_bf16.to(torch.float32).repeat(1, 1, hc_count).contiguous()
        for v in args.variants:
            hidden_states[v][cid] = h_fp32.clone() if v == "FP32_strict" else h_bf16.clone()
    del emb_w
    gc.collect()
    print("[EMBED] Initial hidden states prepared for all variants", flush=True)

    # Step 2: Pre-gather compact PLE tables (only unique n-gram rows needed)
    ple_compacts: dict[int, tuple[torch.Tensor, torch.Tensor]] = {}
    for p_idx, l_idx in enumerate(ple_layer_ids):
        ple_compacts[l_idx] = pregather_ple_compact(shard_index, text_cfg, l_idx, p_idx, cases_token_ids)

    # Step 3: Precompute rotary embeddings per case on GPU (both BF16 and FP32)
    rotary_emb = Qwen4MoeTextRotaryEmbedding(config=text_cfg).to(device)
    pos_embs_bf16: dict[str, tuple[torch.Tensor, torch.Tensor]] = {}
    pos_embs_fp32: dict[str, tuple[torch.Tensor, torch.Tensor]] = {}
    with torch.inference_mode():
        for cid in case_order:
            seq_len = len(cases_token_ids[cid])
            pos_ids = torch.arange(seq_len, device=device, dtype=torch.long).view(1, 1, -1).expand(3, 1, -1)
            dummy_bf16 = torch.empty((1, seq_len, 1), device=device, dtype=torch.bfloat16)
            dummy_fp32 = torch.empty((1, seq_len, 1), device=device, dtype=torch.float32)
            pos_embs_bf16[cid] = rotary_emb(dummy_bf16, pos_ids)
            pos_embs_fp32[cid] = rotary_emb(dummy_fp32, pos_ids)
    del rotary_emb
    torch.cuda.empty_cache()

    # Step 4: Stream layers l = 0 .. num_layers - 1
    variant_spec = {
        "BF16_full_eager": (torch.bfloat16, None, "eager"),
        "BF16_full_sdpa": (torch.bfloat16, None, "sdpa"),
        "BF16_chunk256": (torch.bfloat16, 256, "eager"),
        "BF16_chunk2048": (torch.bfloat16, 2048, "eager"),
        "FP32_strict": (torch.float32, None, "eager"),
    }
    bf16_variants = [v for v in args.variants if v != "FP32_strict"]
    run_fp32 = "FP32_strict" in args.variants

    per_layer_diagnostics: list[dict[str, Any]] = []

    for l_idx in range(num_layers):
        t_l = time.monotonic()
        layer = build_decoder_layer_from_disk(
            text_cfg=text_cfg,
            layer_idx=l_idx,
            shard_index=shard_index,
            ple_compact=ple_compacts.get(l_idx),
            device=device,
        )
        is_full_attn = text_cfg.layer_types[l_idx] != "linear_attention"

        router_by_var: dict[str, list[np.ndarray]] = {v: [] for v in args.variants}
        qsa_by_var: dict[str, dict[str, np.ndarray]] = {v: {} for v in args.variants}

        # Run all BF16 variants first while weights are in BF16
        for v in bf16_variants:
            dtype, csize, aimpl = variant_spec[v]
            for cid in case_order:
                need_qsa = is_full_attn and len(cases_token_ids[cid]) > 2048
                out_cpu, r_idx, q_idx = run_layer_for_case(
                    layer=layer,
                    layer_idx=l_idx,
                    text_cfg=text_cfg,
                    h_cpu=hidden_states[v][cid],
                    input_ids_cpu=cases_input_ids_cpu[cid],
                    pos_emb_gpu=pos_embs_bf16[cid],
                    chunk_size=csize,
                    attn_impl=aimpl,
                    device=device,
                    dtype=dtype,
                    capture_qsa_topk=need_qsa,
                )
                hidden_states[v][cid] = out_cpu
                router_by_var[v].append(r_idx)
                if q_idx is not None:
                    qsa_by_var[v][cid] = q_idx

        # Cast layer in-place to strict FP32 and run FP32_strict
        if run_fp32:
            cast_module_float_dtype(layer, torch.float32)
            dtype, csize, aimpl = variant_spec["FP32_strict"]
            for cid in case_order:
                need_qsa = is_full_attn and len(cases_token_ids[cid]) > 2048
                out_cpu, r_idx, q_idx = run_layer_for_case(
                    layer=layer,
                    layer_idx=l_idx,
                    text_cfg=text_cfg,
                    h_cpu=hidden_states["FP32_strict"][cid],
                    input_ids_cpu=cases_input_ids_cpu[cid],
                    pos_emb_gpu=pos_embs_fp32[cid],
                    chunk_size=csize,
                    attn_impl=aimpl,
                    device=device,
                    dtype=dtype,
                    capture_qsa_topk=need_qsa,
                )
                hidden_states["FP32_strict"][cid] = out_cpu
                router_by_var["FP32_strict"].append(r_idx)
                if q_idx is not None:
                    qsa_by_var["FP32_strict"][cid] = q_idx

        # Free layer before diagnostics/next layer
        del layer
        if l_idx in ple_compacts:
            del ple_compacts[l_idx]
        torch.cuda.empty_cache()

        # Compute per-layer diagnostics
        router_cat = {v: np.concatenate(router_by_var[v], axis=0) for v in args.variants}
        layer_diag: dict[str, Any] = {
            "layer_idx": l_idx,
            "layer_type": text_cfg.layer_types[l_idx],
            "elapsed_sec": round(time.monotonic() - t_l, 2),
            "pairs": {},
        }
        for va, vb in DIAG_PAIRS:
            if va not in args.variants or vb not in args.variants:
                continue
            pkey = f"{va}__vs__{vb}"
            r_stats = compute_router_stats(router_cat[va], router_cat[vb])
            # Hidden divergence weighted over all tokens
            h_a_all = torch.cat([hidden_states[va][cid] for cid in case_order], dim=1)
            h_b_all = torch.cat([hidden_states[vb][cid] for cid in case_order], dim=1)
            h_stats = compute_hidden_div(h_a_all, h_b_all)
            del h_a_all, h_b_all
            entry: dict[str, Any] = {"router": r_stats, "hidden": h_stats}
            if is_full_attn and qsa_by_var[va] and qsa_by_var[vb]:
                qsa_per_case = {}
                for cid in qsa_by_var[va]:
                    if cid in qsa_by_var[vb]:
                        qs = compute_qsa_flip_stats(qsa_by_var[va][cid], qsa_by_var[vb][cid], min_pos=2048)
                        if qs is not None:
                            qsa_per_case[cid] = qs
                if qsa_per_case:
                    tot_p = sum(x["positions"] for x in qsa_per_case.values())
                    entry["qsa_topk"] = {
                        "positions": tot_p,
                        "any_topk_flip_rate": sum(x["any_topk_flip_rate"] * x["positions"] for x in qsa_per_case.values()) / tot_p,
                        "mean_jaccard": sum(x["mean_jaccard"] * x["positions"] for x in qsa_per_case.values()) / tot_p,
                    }
            layer_diag["pairs"][pkey] = entry

        per_layer_diagnostics.append(layer_diag)
        p_fp32 = layer_diag["pairs"].get("FP32_strict__vs__BF16_full_eager")
        p_c256 = layer_diag["pairs"].get("BF16_full_eager__vs__BF16_chunk256")
        msg = f"[L{l_idx:02d} {text_cfg.layer_types[l_idx][:6]}] {layer_diag['elapsed_sec']:.1f}s"
        if p_fp32:
            msg += (
                f" | FP32-BF16: rflip={100*p_fp32['router']['any_expert_flip_rate']:.2f}% "
                f"relL2={p_fp32['hidden']['mean_rel_l2']:.4f} 1-cos={p_fp32['hidden']['mean_one_minus_cos']:.2e}"
            )
        if p_c256:
            msg += (
                f" | Eager-C256: rflip={100*p_c256['router']['any_expert_flip_rate']:.2f}% "
                f"relL2={p_c256['hidden']['mean_rel_l2']:.4f}"
            )
        print(msg, flush=True)
        gc.collect()

    del pos_embs_bf16, pos_embs_fp32
    torch.cuda.empty_cache()

    # Step 5: Apply final hyper_connection_mixer
    t_head = time.monotonic()
    with torch.device("meta"):
        hc_mixer = Qwen4MoeTextGatedResidual(text_cfg, use_combine=False)
    hc_prefix = "model.language_model.hyper_connection_mixer."
    hc_raw = shard_index.load_keys(shard_index.keys_with_prefix(hc_prefix))
    hc_local = {k[len(hc_prefix):]: v for k, v in hc_raw.items()}
    missing, unexpected = hc_mixer.load_state_dict(hc_local, strict=False, assign=True)
    if missing or unexpected:
        raise RuntimeError(f"hyper_connection_mixer mismatch: missing={missing}, unexpected={unexpected}")
    cast_module_float_dtype(hc_mixer, torch.bfloat16)
    hc_mixer.to(device)
    hc_mixer.eval()

    final_hidden: dict[str, dict[str, torch.Tensor]] = {v: {} for v in args.variants}
    with torch.inference_mode():
        for v in bf16_variants:
            for cid in case_order:
                h_gpu = hidden_states[v][cid].to(device=device, dtype=torch.bfloat16)
                final_hidden[v][cid] = hc_mixer(h_gpu).detach().to(device="cpu", dtype=torch.bfloat16)
                del h_gpu
        if run_fp32:
            cast_module_float_dtype(hc_mixer, torch.float32)
            for cid in case_order:
                h_gpu = hidden_states["FP32_strict"][cid].to(device=device, dtype=torch.float32)
                final_hidden["FP32_strict"][cid] = hc_mixer(h_gpu).detach().to(device="cpu", dtype=torch.float32)
                del h_gpu
    del hc_mixer, hidden_states
    torch.cuda.empty_cache()

    # Step 6: Load lm_head once and compute exact FP64 KLD for ALL ordered pairs
    lm_head_bf16 = shard_index.load_keys(["lm_head.weight"])["lm_head.weight"].to(device=device, dtype=torch.bfloat16)
    # Slice lm_head directly to valid_vocab (248,077 rows) -> saves compute & memory while exact!
    lm_head_valid_bf16 = lm_head_bf16.index_select(0, vocab_t_gpu).contiguous()
    lm_head_valid_fp32 = lm_head_valid_bf16.to(torch.float32).contiguous()
    del lm_head_bf16
    torch.cuda.empty_cache()

    # Eval names include all computed variants + BF16_existing_ref + FP32_strict_bf16out (ablation of logit storage)
    eval_names = list(args.variants)
    if run_fp32:
        eval_names.append("FP32_strict_bf16logits")
    eval_names.append("BF16_existing_ref")

    # Accumulators per ordered pair (ref_name, cand_name)
    ordered_pairs = [(a, b) for a in eval_names for b in eval_names if a != b]
    pair_acc: dict[tuple[str, str], dict[str, Any]] = {}
    for pair in ordered_pairs:
        pair_acc[pair] = {
            "cases": [],
            "all_kls": [],
            "all_tops": [],
            "all_top5": [],
            "ref_nlls": [],
            "cand_nlls": [],
            "max_abs_delta": 0.0,
        }

    # Verify vocab is contiguous 0..len(vocab)-1 for fast indexing of target token IDs
    is_contiguous_vocab = bool(np.array_equal(vocab, np.arange(len(vocab), dtype=np.int64)))

    packed_ref_path = args.ref_dir / "logits.safetensors"
    with safe_open(str(packed_ref_path), framework="pt", device="cpu") as ref_handle, torch.inference_mode():
        for cid in case_order:
            ids = cases_token_ids[cid]
            seq_len = len(ids)
            ref_meta = ref_cases_meta[cid]
            tensor_key = ref_meta.get("tensor_key", cid)
            ref_slice = ref_handle.get_slice(tensor_key)

            # Per-case buffers per pair
            c_kls = {p: [] for p in ordered_pairs}
            c_tops = {p: [] for p in ordered_pairs}
            c_top5 = {p: [] for p in ordered_pairs}
            c_rnll = {p: [] for p in ordered_pairs}
            c_cnll = {p: [] for p in ordered_pairs}
            c_maxd = {p: 0.0 for p in ordered_pairs}

            for start in range(0, seq_len, args.logit_chunk):
                end = min(seq_len, start + args.logit_chunk)
                cnt = end - start

                # Compute FP64 logits [cnt, 248077] for each eval variant on GPU
                logits_f64: dict[str, torch.Tensor] = {}
                for v in bf16_variants:
                    h_c = final_hidden[v][cid][0, start:end, :].to(device=device, dtype=torch.bfloat16)
                    lg = torch.nn.functional.linear(h_c, lm_head_valid_bf16)
                    logits_f64[v] = lg.to(torch.float64)
                    del h_c, lg
                if run_fp32:
                    h_c = final_hidden["FP32_strict"][cid][0, start:end, :].to(device=device, dtype=torch.float32)
                    lg = torch.nn.functional.linear(h_c, lm_head_valid_fp32)
                    logits_f64["FP32_strict"] = lg.to(torch.float64)
                    logits_f64["FP32_strict_bf16logits"] = lg.to(torch.bfloat16).to(torch.float64)
                    del h_c, lg

                ref_chunk = ref_slice[start:end][:, vocab_t_cpu].to(device=device, dtype=torch.float64)
                logits_f64["BF16_existing_ref"] = ref_chunk

                # Precompute log_softmax, probs, top1, top5, and target NLL per variant once!
                logp_map: dict[str, torch.Tensor] = {}
                prob_map: dict[str, torch.Tensor] = {}
                top1_map: dict[str, torch.Tensor] = {}
                top5_map: dict[str, np.ndarray] = {}
                nll_map: dict[str, np.ndarray] = {}

                # Targets for positions i with i+1 < seq_len
                valid_nll_cnt = min(end, seq_len - 1) - start
                if valid_nll_cnt > 0:
                    tgt_ids = np.asarray(ids[start + 1 : start + 1 + valid_nll_cnt], dtype=np.int64)
                    tgt_idx = tgt_ids if is_contiguous_vocab else np.searchsorted(vocab, tgt_ids)
                    tgt_idx_gpu = torch.from_numpy(tgt_idx).to(device=device, dtype=torch.long)
                    row_idx_gpu = torch.arange(valid_nll_cnt, device=device, dtype=torch.long)
                else:
                    tgt_idx_gpu = None
                    row_idx_gpu = None

                for name in eval_names:
                    lg = logits_f64[name]
                    if not bool(torch.isfinite(lg).all()):
                        raise RuntimeError(f"Non-finite logits in {name} case={cid} [{start}:{end}]")
                    lp = torch.log_softmax(lg, dim=-1)
                    logp_map[name] = lp
                    prob_map[name] = torch.exp(lp)
                    top1_map[name] = torch.argmax(lg, dim=-1)
                    top5_map[name] = torch.topk(lg, 5, dim=-1).indices.cpu().numpy()
                    if valid_nll_cnt > 0:
                        nll_map[name] = (-lp[row_idx_gpu, tgt_idx_gpu]).cpu().numpy()
                    else:
                        nll_map[name] = np.empty(0, dtype=np.float64)

                # Evaluate all ordered pairs (A, B)
                for va, vb in ordered_pairs:
                    kl_b = torch.sum(prob_map[va] * (logp_map[va] - logp_map[vb]), dim=-1).clamp_min(0.0).cpu().numpy()
                    top_b = (top1_map[va] == top1_map[vb]).to(torch.int8).cpu().numpy()
                    # Top-5 overlap vectorized [cnt, 5, 1] == [cnt, 1, 5]
                    t5_a = top5_map[va]
                    t5_b = top5_map[vb]
                    ov_b = (t5_a[:, :, None] == t5_b[:, None, :]).any(axis=2).sum(axis=1).astype(np.float64) / 5.0
                    md = float(torch.max(torch.abs(logits_f64[va] - logits_f64[vb])).item())

                    p = (va, vb)
                    c_kls[p].append(kl_b)
                    c_tops[p].append(top_b)
                    c_top5[p].append(ov_b)
                    if valid_nll_cnt > 0:
                        c_rnll[p].append(nll_map[va])
                        c_cnll[p].append(nll_map[vb])
                    if md > c_maxd[p]:
                        c_maxd[p] = md

                del logits_f64, logp_map, prob_map, top1_map, top5_map, nll_map

            # Finalize case for each pair
            for p in ordered_pairs:
                kls_arr = np.concatenate(c_kls[p])
                tops_arr = np.concatenate(c_tops[p])
                top5_arr = np.concatenate(c_top5[p])
                rnll_arr = np.concatenate(c_rnll[p])
                cnll_arr = np.concatenate(c_cnll[p])
                acc = pair_acc[p]
                acc["all_kls"].append(kls_arr)
                acc["all_tops"].append(tops_arr)
                acc["all_top5"].append(top5_arr)
                acc["ref_nlls"].append(rnll_arr)
                acc["cand_nlls"].append(cnll_arr)
                acc["max_abs_delta"] = max(acc["max_abs_delta"], c_maxd[p])
                acc["cases"].append({
                    "id": cid,
                    "positions": seq_len,
                    "mean_kld": float(np.mean(kls_arr)),
                    "median_kld": float(np.median(kls_arr)),
                    "p95_kld": float(np.quantile(kls_arr, 0.95)),
                    "p99_kld": float(np.quantile(kls_arr, 0.99)),
                    "max_kld": float(np.max(kls_arr)),
                    "top1_agreement": float(np.mean(tops_arr)),
                    "top5_overlap": float(np.mean(top5_arr)),
                    "reference_ppl": float(np.exp(np.mean(rnll_arr))),
                    "candidate_ppl": float(np.exp(np.mean(cnll_arr))),
                    "max_abs_delta": float(c_maxd[p]),
                })
            print(f"[EVAL-CASE] {cid} ({seq_len} pos) done", flush=True)

    print(f"[EVAL-DONE] All {len(ordered_pairs)} ordered pairs evaluated in {time.monotonic() - t_head:.1f}s", flush=True)

    # Assemble final structured JSON
    prose_ids = {"en_prose_129", "ja_prose_129", "zh_tech_257"}
    pairwise_results: dict[str, Any] = {}
    for va, vb in ordered_pairs:
        p = (va, vb)
        acc = pair_acc[p]
        all_kls = np.concatenate(acc["all_kls"])
        all_tops = np.concatenate(acc["all_tops"])
        all_top5 = np.concatenate(acc["all_top5"])
        ref_nlls = np.concatenate(acc["ref_nlls"])
        cand_nlls = np.concatenate(acc["cand_nlls"])

        # Prose vs Code+Structured splits
        prose_idx = [i for i, c in enumerate(acc["cases"]) if c["id"] in prose_ids]
        code_idx = [i for i, c in enumerate(acc["cases"]) if c["id"] not in prose_ids]
        prose_summary = summarize_pair_stats(
            [acc["cases"][i] for i in prose_idx],
            np.concatenate([acc["all_kls"][i] for i in prose_idx]),
            np.concatenate([acc["all_tops"][i] for i in prose_idx]),
            np.concatenate([acc["all_top5"][i] for i in prose_idx]),
            np.concatenate([acc["ref_nlls"][i] for i in prose_idx]),
            np.concatenate([acc["cand_nlls"][i] for i in prose_idx]),
            max(acc["cases"][i]["max_abs_delta"] for i in prose_idx),
        )
        code_summary = summarize_pair_stats(
            [acc["cases"][i] for i in code_idx],
            np.concatenate([acc["all_kls"][i] for i in code_idx]),
            np.concatenate([acc["all_tops"][i] for i in code_idx]),
            np.concatenate([acc["all_top5"][i] for i in code_idx]),
            np.concatenate([acc["ref_nlls"][i] for i in code_idx]),
            np.concatenate([acc["cand_nlls"][i] for i in code_idx]),
            max(acc["cases"][i]["max_abs_delta"] for i in code_idx),
        )

        pkey = f"{va}__to__{vb}"
        pairwise_results[pkey] = {
            "reference": va,
            "candidate": vb,
            "definition": f"KL(softmax({va}) || softmax({vb})), T=1.0, FP64, nats",
            "summary_all": summarize_pair_stats(
                acc["cases"], all_kls, all_tops, all_top5, ref_nlls, cand_nlls, acc["max_abs_delta"]
            ),
            "summary_prose": prose_summary,
            "summary_code_struct": code_summary,
            "cases": acc["cases"],
        }

    # Print key summary table to stdout
    print("\n=== KEY PAIRWISE KLD SUMMARY (8 cases, 20,841 positions, FP64, nats) ===", flush=True)
    key_pairs = [
        ("FP32_strict", "BF16_full_eager"),
        ("BF16_full_eager", "FP32_strict"),
        ("FP32_strict", "FP32_strict_bf16logits"),
        ("BF16_full_eager", "BF16_existing_ref"),
        ("BF16_existing_ref", "BF16_full_eager"),
        ("BF16_existing_ref", "FP32_strict"),
        ("FP32_strict", "BF16_existing_ref"),
        ("BF16_full_eager", "BF16_full_sdpa"),
        ("BF16_full_sdpa", "BF16_full_eager"),
        ("BF16_full_eager", "BF16_chunk256"),
        ("BF16_chunk256", "BF16_full_eager"),
        ("BF16_full_eager", "BF16_chunk2048"),
        ("BF16_chunk2048", "BF16_full_eager"),
        ("BF16_existing_ref", "BF16_chunk256"),
        ("FP32_strict", "BF16_chunk256"),
        ("BF16_chunk256", "FP32_strict"),
        ("FP32_strict", "BF16_full_sdpa"),
    ]
    for va, vb in key_pairs:
        pkey = f"{va}__to__{vb}"
        if pkey in pairwise_results:
            s = pairwise_results[pkey]["summary_all"]
            sp = pairwise_results[pkey]["summary_prose"]
            sc = pairwise_results[pkey]["summary_code_struct"]
            print(
                f"  KL({va:22s} || {vb:22s}): "
                f"mean={s['mean_kld']:.6f} med={s['median_kld']:.6f} macro={s['macro_kld']:.6f} "
                f"p95={s['p95_kld']:.6f} top1={100*s['top1_agreement']:.2f}% top5={100*s['top5_overlap']:.2f}% "
                f"pplΔ={s['ppl_delta_pct']:+.3f}% | prose={sp['mean_kld']:.6f} code={sc['mean_kld']:.6f}",
                flush=True,
            )

    out_doc = {
        "schema": "bf16-noise-floor-v1",
        "model_id": ref_manifest.get("model_id", "Qwen/Qwen4-35B-A3B"),
        "revision": ref_manifest.get("revision"),
        "environment": {
            "torch_version": torch.__version__,
            "hip_version": getattr(torch.version, "hip", None),
            "transformers_version": transformers.__version__,
            "gpu_name": torch.cuda.get_device_name(device),
            "allow_tf32_matmul": torch.backends.cuda.matmul.allow_tf32,
            "allow_tf32_cudnn": torch.backends.cudnn.allow_tf32,
            "float32_matmul_precision": torch.get_float32_matmul_precision(),
        },
        "sdpa_probe": sdpa_probe,
        "valid_vocab_size": int(len(vocab)),
        "total_positions": total_positions,
        "cases_order": case_order,
        "variants_computed": args.variants,
        "variants_evaluated": eval_names,
        "elapsed_seconds": round(time.monotonic() - t_start, 2),
        "per_layer_diagnostics": per_layer_diagnostics,
        "pairwise": pairwise_results,
    }

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(out_doc, indent=2, ensure_ascii=False, allow_nan=False) + "\n", encoding="utf-8")
    print(f"[DONE] Saved full results to {args.output} ({out_doc['elapsed_seconds']}s)", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
