"""Shared concurrency early-stop rule (< 10.0 tok/s/user) across all R9700 benchmark suites.

Imported by both:
- ``repro`` (7-series cross-engine comparison on 1x R9700)
- shelf-internal / Track B multi-GPU runners (1x / 2x / 4x R9700)
"""

from __future__ import annotations

from typing import Any

DEFAULT_MIN_USER_DECODE_TPS = 10.0


def should_stop_concurrency_sweep(
    user_decode_tps: float | None,
    threshold: float | None = DEFAULT_MIN_USER_DECODE_TPS,
) -> bool:
    """Return True when measured per-user decode throughput falls below the cutoff threshold."""
    if threshold is None or user_decode_tps is None:
        return False
    return float(user_decode_tps) < float(threshold)


def format_low_user_tps_reason(
    trigger_c: int,
    trigger_user_tps: float,
    threshold: float = DEFAULT_MIN_USER_DECODE_TPS,
) -> str:
    """Return standardized ``na_reason`` string for skipped higher-concurrency cells."""
    return f"skipped (c={int(trigger_c)} user_decode_tps={float(trigger_user_tps):.2f} < {float(threshold):.1f} tok/s)"


def make_skipped_concurrency_cell(
    trigger_c: int,
    trigger_user_tps: float,
    threshold: float = DEFAULT_MIN_USER_DECODE_TPS,
) -> dict[str, Any]:
    """Build standardized concurrency_sweep cell for a concurrency level skipped by early-stop."""
    return {
        "agg_decode_tps": None,
        "user_decode_tps": None,
        "ttft_p50_ms": None,
        "skipped_low_user_tps": True,
        "na_reason": format_low_user_tps_reason(trigger_c, trigger_user_tps, threshold),
    }


def find_concurrency_cutoff_trigger(
    concurrency_sweep: dict[str, Any],
    threshold: float | None = DEFAULT_MIN_USER_DECODE_TPS,
) -> tuple[int, float] | None:
    """Return ``(trigger_c, user_decode_tps)`` for the lowest concurrency triggering cutoff, or None."""
    if threshold is None:
        return None
    ordered: list[tuple[int, dict[str, Any]]] = []
    for k, cell in (concurrency_sweep or {}).items():
        if not isinstance(cell, dict):
            continue
        try:
            ordered.append((int(k), cell))
        except (TypeError, ValueError):
            continue
    ordered.sort(key=lambda item: item[0])
    for c, cell in ordered:
        user_tps = cell.get("user_decode_tps")
        if user_tps is not None and should_stop_concurrency_sweep(float(user_tps), threshold):
            return c, float(user_tps)
    return None
