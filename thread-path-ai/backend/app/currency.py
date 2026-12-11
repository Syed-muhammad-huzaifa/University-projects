"""Money display helpers.

The routing engine prices everything in US dollars (the dataset's unit), but the mill and the
people reading the reports think in Pakistani rupees. We keep the engine untouched and convert
only where a human (or the AI) reads a number. Change the rate with the ``USD_TO_PKR`` env var.
"""

from __future__ import annotations

import os
from typing import Any

USD_TO_PKR: float = float(os.getenv("USD_TO_PKR", "280"))


def to_pkr(usd: float) -> float:
    return usd * USD_TO_PKR


def pkr(usd: float) -> str:
    """'Rs 363,440' — whole rupees only."""
    value = round(to_pkr(usd))
    return f"{'-' if value < 0 else ''}Rs {abs(value):,}"


def pkr_signed(usd: float) -> str:
    """'+Rs 8,120' / '-Rs 1,400' for deltas."""
    value = round(to_pkr(usd))
    if value == 0:
        return "Rs 0"
    return f"{'+' if value > 0 else '-'}Rs {abs(value):,}"


def pkr_payload(data: Any) -> Any:
    """Return a copy of ``data`` where every ``*_usd`` number becomes ``*_pkr`` (converted).

    Used for everything the AI reads, so the model only ever sees rupees and cannot quote dollars.
    """
    if isinstance(data, dict):
        out: dict[str, Any] = {}
        for key, value in data.items():
            if key.endswith("_usd") and isinstance(value, (int, float)):
                out[key[: -len("_usd")] + "_pkr"] = round(to_pkr(float(value)))
            elif key == "cost_per_1k" and isinstance(value, (int, float)):
                out["cost_per_1k_pkr"] = round(to_pkr(float(value)))
            else:
                out[key] = pkr_payload(value)
        return out
    if isinstance(data, list):
        return [pkr_payload(v) for v in data]
    return data
