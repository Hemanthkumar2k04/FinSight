from __future__ import annotations

from typing import Any

from backend.store import get_parsed


EXPENSE_RATIO_TABLE = {
    "Mirae Asset Large Cap": {"regular": 1.62, "direct": 0.57},
    "Axis Bluechip": {"regular": 1.71, "direct": 0.52},
    "HDFC Flexi Cap": {"regular": 1.78, "direct": 0.78},
    "HDFC Top 100": {"regular": 1.57, "direct": 0.62},
    "SBI Small Cap": {"regular": 1.78, "direct": 0.74},
    "SBI Bluechip": {"regular": 1.56, "direct": 0.94},
    "Parag Parikh Flexi Cap": {"regular": 1.34, "direct": 0.78},
    "Kotak Emerging Equity": {"regular": 1.68, "direct": 0.54},
    "ICICI Pru Technology": {"regular": 1.94, "direct": 0.94},
    "Nippon India Small Cap": {"regular": 1.92, "direct": 0.84},
    "Quant Small Cap": {"regular": 1.90, "direct": 0.63},
    "DSP Midcap": {"regular": 1.76, "direct": 0.74},
    "UTI Nifty 50 Index": {"regular": 0.32, "direct": 0.20},
    "Axis Midcap": {"regular": 1.78, "direct": 0.61},
    "Motilal Oswal Midcap": {"regular": 1.88, "direct": 0.70},
    "Canara Robeco Equity Hybrid": {"regular": 1.82, "direct": 0.62},
    "HDFC Balanced Advantage": {"regular": 1.67, "direct": 0.82},
    "ICICI Pru Balanced Advantage": {"regular": 1.74, "direct": 0.74},
    "SBI Equity Hybrid": {"regular": 1.66, "direct": 0.71},
    "Mirae Asset Emerging Bluechip": {"regular": 1.85, "direct": 0.70},
}


def _normalize(name: str) -> str:
    return " ".join("".join(ch.lower() if ch.isalnum() else " " for ch in name).split())


def _canonical(name: str) -> str | None:
    n = _normalize(name)
    for key in EXPENSE_RATIO_TABLE:
        k = _normalize(key)
        if k in n or n in k:
            return key
    return None


async def check_expense_ratios(args: dict[str, Any], session_id: str) -> dict[str, Any]:
    try:
        parsed = get_parsed(session_id)
        holdings = parsed.get("holdings", [])
        if not holdings:
            return {"error": "No parsed holdings found. Call parse_portfolio first."}

        total_value = 0.0
        weighted_cost = 0.0
        annual_drag_rs = 0.0
        high_cost_funds: list[dict[str, Any]] = []
        direct_plan_suggestions: list[dict[str, Any]] = []
        total_potential_saving = 0.0
        warnings: list[str] = []

        for holding in holdings:
            fund_name = str(holding.get("fund_name", ""))
            value = float(holding.get("current_value", 0.0))
            total_value += value

            canonical = _canonical(fund_name)
            if not canonical:
                warnings.append(f"Expense ratio unavailable for fund: {fund_name}")
                continue

            ratios = EXPENSE_RATIO_TABLE[canonical]
            is_direct = "direct" in fund_name.lower()
            applied_ratio = ratios["direct"] if is_direct else ratios["regular"]

            weighted_cost += value * applied_ratio
            annual_drag_rs += value * (applied_ratio / 100.0)

            if applied_ratio > 1.0:
                high_cost_funds.append(
                    {
                        "fund": fund_name,
                        "expense_ratio_pct": applied_ratio,
                        "annual_drag_rs": round(value * (applied_ratio / 100.0), 2),
                    }
                )

            if not is_direct:
                diff = max(ratios["regular"] - ratios["direct"], 0.0)
                potential = value * (diff / 100.0)
                total_potential_saving += potential
                direct_plan_suggestions.append(
                    {
                        "fund": fund_name,
                        "suggested_direct_plan": canonical + " Direct Plan",
                        "current_ratio_pct": ratios["regular"],
                        "direct_ratio_pct": ratios["direct"],
                        "potential_saving_rs": round(potential, 2),
                    }
                )

        weighted_avg = (weighted_cost / total_value) if total_value else 0.0

        return {
            "weighted_avg_pct": round(weighted_avg, 3),
            "annual_drag_rs": round(annual_drag_rs, 2),
            "high_cost_funds": high_cost_funds,
            "direct_plan_suggestions": direct_plan_suggestions,
            "total_potential_saving_rs": round(total_potential_saving, 2),
            "warnings": warnings,
        }
    except Exception as exc:
        return {"error": f"Failed to evaluate expense ratios: {str(exc)}"}
