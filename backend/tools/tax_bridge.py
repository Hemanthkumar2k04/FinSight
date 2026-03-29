from __future__ import annotations

from collections import defaultdict, deque
from datetime import date, datetime
from typing import Any

from backend.store import get_parsed

CURRENT_FY_START = date(2024, 4, 1)
CURRENT_FY_END = date(2025, 3, 31)
UNREALIZED_AS_OF = date(2025, 3, 29)
LTCG_EXEMPTION_LIMIT = 125000.0
LTCG_RATE = 0.125
STCG_RATE = 0.20

# Hardcoded equity universe used by demo CAMS data. Unknown funds default to equity.
EQUITY_FUNDS = {
    "parag parikh flexi cap fund - direct growth",
    "uti nifty 50 index fund - direct growth",
    "sbi small cap fund - direct growth",
    "kotak emerging equity fund - direct growth",
    "icici pru technology fund - regular growth",
    "quant small cap fund - regular growth",
    "dsp midcap fund - regular growth",
    "nippon india small cap fund - regular growth",
    "mirae asset large cap fund - direct growth",
    "axis bluechip fund - direct growth",
    "hdfc flexi cap fund - direct growth",
    "hdfc top 100 fund - direct growth",
    "sbi bluechip fund - direct growth",
    "motilal oswal midcap fund - direct growth",
    "canara robeco equity hybrid fund - direct growth",
}


def _to_float(value: Any) -> float:
    if value is None:
        return 0.0
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).strip().replace(",", "")
    if not text:
        return 0.0
    try:
        return float(text)
    except ValueError:
        return 0.0


def _parse_date(value: Any) -> date | None:
    text = str(value or "").strip()
    if not text:
        return None

    fmts = (
        "%d-%b-%Y",
        "%d-%b-%y",
        "%d-%m-%Y",
        "%d-%m-%y",
        "%d/%m/%Y",
        "%d/%m/%y",
        "%Y-%m-%d",
    )
    for fmt in fmts:
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue
    return None


def _is_equity_fund(fund_name: str) -> bool:
    normalized = fund_name.strip().lower()
    if normalized in EQUITY_FUNDS:
        return True
    return True


def _lot_holding_days(buy_date: date, sell_or_today: date) -> int:
    return max((sell_or_today - buy_date).days, 0)


def _classify_gain(holding_days: int) -> str:
    return "ltcg" if holding_days > 365 else "stcg"


def calculate_mf_tax(session_id: str, redemptions_only: bool = False) -> dict[str, Any]:
    parsed = get_parsed(session_id)
    holdings = parsed.get("holdings") or []

    if not holdings:
        empty_result = {
            "realized": {"ltcg": 0.0, "stcg": 0.0, "ltcg_tax": 0.0, "stcg_tax": 0.0},
            "unrealized": {
                "ltcg": 0.0,
                "stcg": 0.0,
                "ltcg_tax_if_redeemed": 0.0,
                "stcg_tax_if_redeemed": 0.0,
            },
            "total_tax_liability": 0.0,
            "ltcg_exempt_used": 0.0,
            "ltcg_headroom_remaining": LTCG_EXEMPTION_LIMIT,
            "harvesting_opportunities": [],
            "book_gains_suggestions": [],
            "regime_note": "Rates: LTCG 12.5% (₹1.25L exempt), STCG 20% — post Budget 2024",
        }
        return empty_result

    realized = {"ltcg": 0.0, "stcg": 0.0}
    unrealized = {"ltcg": 0.0, "stcg": 0.0}

    harvestable_by_fund: dict[str, float] = defaultdict(float)
    unrealized_ltcg_gain_by_fund: dict[str, float] = defaultdict(float)

    for holding in holdings:
        fund_name = str(holding.get("fund_name") or "Unknown Fund")
        if not _is_equity_fund(fund_name):
            continue

        txns = holding.get("transactions") or []
        purchase_lots: deque[dict[str, Any]] = deque()
        fallback_current_nav = _to_float(holding.get("current_nav"))
        current_nav = fallback_current_nav

        for txn in txns:
            txn_type = str(txn.get("type") or "").strip().lower()
            txn_date = _parse_date(txn.get("date"))
            if not txn_date:
                continue

            units = abs(_to_float(txn.get("units")))
            nav = _to_float(txn.get("nav"))
            amount = _to_float(txn.get("amount"))

            if txn_type in {"purchase", "sip"} and amount > 0 and units > 0 and nav > 0:
                purchase_lots.append({"date": txn_date, "units": units, "nav": nav})
            elif txn_type == "redemption" and amount < 0 and units > 0 and nav > 0:
                remaining_to_match = units

                while remaining_to_match > 1e-9 and purchase_lots:
                    lot = purchase_lots[0]
                    matched_units = min(lot["units"], remaining_to_match)
                    holding_days = _lot_holding_days(lot["date"], txn_date)
                    gain = (nav - lot["nav"]) * matched_units

                    if CURRENT_FY_START <= txn_date <= CURRENT_FY_END:
                        bucket = _classify_gain(holding_days)
                        realized[bucket] += gain

                    lot["units"] -= matched_units
                    remaining_to_match -= matched_units
                    if lot["units"] <= 1e-9:
                        purchase_lots.popleft()

            elif txn_type == "current value" and nav > 0:
                current_nav = nav

        if redemptions_only:
            continue

        for lot in purchase_lots:
            if lot["units"] <= 1e-9 or current_nav <= 0:
                continue

            holding_days = _lot_holding_days(lot["date"], UNREALIZED_AS_OF)
            gain = (current_nav - lot["nav"]) * lot["units"]
            bucket = _classify_gain(holding_days)
            unrealized[bucket] += gain

            if bucket == "stcg" and gain < 0:
                harvestable_by_fund[fund_name] += abs(gain)
            if bucket == "ltcg" and gain > 0:
                unrealized_ltcg_gain_by_fund[fund_name] += gain

    realized_ltcg = realized["ltcg"]
    realized_stcg = realized["stcg"]
    unrealized_ltcg = unrealized["ltcg"]
    unrealized_stcg = unrealized["stcg"]

    ltcg_total = realized_ltcg + unrealized_ltcg
    stcg_total = realized_stcg + unrealized_stcg

    realized_ltcg_tax = max(0.0, realized_ltcg - LTCG_EXEMPTION_LIMIT) * LTCG_RATE
    realized_stcg_tax = max(0.0, realized_stcg) * STCG_RATE

    unrealized_ltcg_tax_if_redeemed = (
        max(0.0, unrealized_ltcg - LTCG_EXEMPTION_LIMIT) * LTCG_RATE
    )
    unrealized_stcg_tax_if_redeemed = max(0.0, unrealized_stcg) * STCG_RATE

    ltcg_exempt_used = min(max(ltcg_total, 0.0), LTCG_EXEMPTION_LIMIT)
    ltcg_taxable = max(0.0, ltcg_total - LTCG_EXEMPTION_LIMIT)
    ltcg_tax = ltcg_taxable * LTCG_RATE
    stcg_tax = max(0.0, stcg_total) * STCG_RATE
    total_tax = ltcg_tax + stcg_tax

    harvesting_opportunities: list[dict[str, Any]] = []
    for fund, loss in sorted(
        harvestable_by_fund.items(), key=lambda x: x[1], reverse=True
    ):
        saved = loss * STCG_RATE
        harvesting_opportunities.append(
            {
                "fund": fund,
                "unrealized_loss": round(loss, 2),
                "stcg_tax_saved_if_booked": round(saved, 2),
                "action": "Redeem and switch back (after exit-load/tax checks) to set off STCG gains this FY.",
            }
        )

    ltcg_headroom = max(0.0, LTCG_EXEMPTION_LIMIT - max(ltcg_total, 0.0))
    book_gains_suggestions: list[dict[str, Any]] = []
    remaining_headroom = ltcg_headroom

    if remaining_headroom > 0:
        candidates = sorted(
            unrealized_ltcg_gain_by_fund.items(), key=lambda x: x[1], reverse=True
        )
        for fund, gain in candidates:
            if remaining_headroom <= 1e-9:
                break
            bookable = min(gain, remaining_headroom)
            if bookable <= 0:
                continue
            book_gains_suggestions.append(
                {
                    "fund": fund,
                    "bookable_gain": round(bookable, 2),
                    "tax_saving": round(bookable * LTCG_RATE, 2),
                    "action": "Book gains before Mar 31 and optionally re-enter to reset cost basis tax-free.",
                }
            )
            remaining_headroom -= bookable

    return {
        "realized": {
            "ltcg": round(realized_ltcg, 2),
            "stcg": round(realized_stcg, 2),
            "ltcg_tax": round(realized_ltcg_tax, 2),
            "stcg_tax": round(realized_stcg_tax, 2),
        },
        "unrealized": {
            "ltcg": round(unrealized_ltcg, 2),
            "stcg": round(unrealized_stcg, 2),
            "ltcg_tax_if_redeemed": round(unrealized_ltcg_tax_if_redeemed, 2),
            "stcg_tax_if_redeemed": round(unrealized_stcg_tax_if_redeemed, 2),
        },
        "total_tax_liability": round(total_tax, 2),
        "ltcg_exempt_used": round(ltcg_exempt_used, 2),
        "ltcg_headroom_remaining": round(ltcg_headroom, 2),
        "harvesting_opportunities": harvesting_opportunities,
        "book_gains_suggestions": book_gains_suggestions,
        "regime_note": "Rates: LTCG 12.5% (₹1.25L exempt), STCG 20% — post Budget 2024",
    }
