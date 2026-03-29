from __future__ import annotations

from datetime import date
from typing import Any

import numpy as np
import pandas as pd
from scipy.optimize import brentq

from backend.store import get_parsed


def _normalized(text: str) -> str:
    return "".join(ch.lower() for ch in text if ch.isalnum() or ch.isspace()).strip()


def _txn_sign(txn_type: str) -> int:
    t = (txn_type or "").lower()
    inflow_keywords = ["redeem", "switch out", "sell", "dividend payout", "stp out"]
    return 1 if any(k in t for k in inflow_keywords) else -1


def _build_cashflows(
    holdings: list[dict[str, Any]], fund_name: str
) -> tuple[list[tuple[pd.Timestamp, float]], str]:
    selected = holdings
    label = "Portfolio"

    if fund_name.lower() != "all":
        target = _normalized(fund_name)
        selected = [
            h for h in holdings if target in _normalized(h.get("fund_name", ""))
        ]
        label = fund_name

    cashflows: list[tuple[pd.Timestamp, float]] = []
    for holding in selected:
        txns = holding.get("transactions", [])
        for txn in txns:
            dt = pd.to_datetime(txn.get("date"), dayfirst=True, errors="coerce")
            if pd.isna(dt):
                continue
            amount = float(txn.get("amount", 0.0))
            signed = amount * _txn_sign(str(txn.get("type", "")))
            cashflows.append((dt.normalize(), signed))

    current_total = float(sum(h.get("current_value", 0.0) for h in selected))
    cashflows.append((pd.Timestamp(date.today()), current_total))

    cashflows.sort(key=lambda x: x[0])
    return cashflows, label


def _solve_xirr(cashflows: list[tuple[pd.Timestamp, float]]) -> float | None:
    if len(cashflows) < 2:
        return None

    values = np.array([cf for _, cf in cashflows], dtype=float)
    dates = [d for d, _ in cashflows]
    t0 = dates[0]
    times = np.array([(d - t0).days / 365.25 for d in dates], dtype=float)

    if np.all(values >= 0) or np.all(values <= 0):
        return None

    def npv(rate: float) -> float:
        return float(np.sum(values / np.power(1.0 + rate, times)))

    brackets = [(-0.9999, 10.0), (-0.9999, 25.0), (-0.9999, 100.0)]
    for low, high in brackets:
        try:
            f_low = npv(low)
            f_high = npv(high)
            if np.sign(f_low) == np.sign(f_high):
                continue
            root = brentq(npv, low, high, maxiter=500)
            return root
        except Exception:
            continue
    return None


async def calculate_xirr(args: dict[str, Any], session_id: str) -> dict[str, Any]:
    try:
        fund_name = str(args.get("fund_name", "all"))
        parsed = get_parsed(session_id)
        holdings = parsed.get("holdings", [])
        if not holdings:
            return {"error": "No parsed holdings found. Call parse_portfolio first."}

        cashflows, label = _build_cashflows(holdings, fund_name)
        if len(cashflows) <= 2:
            return {
                "xirr": None,
                "label": label,
                "fund": fund_name,
                "warning": "Insufficient transactions for reliable XIRR",
            }

        xirr_value = _solve_xirr(cashflows)
        if xirr_value is None or pd.isna(xirr_value):
            return {
                "xirr": None,
                "label": label,
                "fund": fund_name,
                "warning": "XIRR non-convergence",
            }

        return {
            "xirr": round(xirr_value * 100.0, 2),
            "label": label,
            "fund": fund_name,
        }
    except Exception as exc:
        return {"error": f"Failed to calculate XIRR: {str(exc)}"}
