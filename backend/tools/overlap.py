from __future__ import annotations

from collections import Counter
from itertools import combinations
from typing import Any

from backend.store import get_parsed


FUND_HOLDINGS: dict[str, list[str]] = {
    "Mirae Asset Large Cap": ["HDFC Bank", "Reliance Industries", "Infosys", "ICICI Bank", "TCS", "Larsen & Toubro", "Axis Bank", "Bajaj Finance", "Kotak Mahindra Bank", "HUL"],
    "Axis Bluechip": ["HDFC Bank", "ICICI Bank", "Infosys", "TCS", "Reliance Industries", "Kotak Mahindra Bank", "Bajaj Finance", "SBI", "HCLTech", "Sun Pharma"],
    "HDFC Flexi Cap": ["HDFC Bank", "ICICI Bank", "Reliance Industries", "Infosys", "TCS", "NTPC", "Larsen & Toubro", "SBI", "HUL", "Bharti Airtel"],
    "HDFC Top 100": ["HDFC Bank", "ICICI Bank", "Reliance Industries", "Infosys", "TCS", "Larsen & Toubro", "Axis Bank", "ITC", "Bajaj Finance", "HUL"],
    "SBI Small Cap": ["Elgi Equipments", "Blue Star", "V-Guard", "Carborundum", "Aegis Logistics", "Kalpataru Projects", "Greenply", "Amara Raja", "Sudarshan Chemical", "KEI Industries"],
    "SBI Bluechip": ["HDFC Bank", "ICICI Bank", "Reliance Industries", "Infosys", "TCS", "Larsen & Toubro", "Axis Bank", "Kotak Mahindra Bank", "HUL", "ITC"],
    "Parag Parikh Flexi Cap": ["HDFC Bank", "ICICI Bank", "Infosys", "Bajaj Holdings", "Coal India", "ITC", "Power Grid", "Alphabet", "Meta", "Microsoft"],
    "Kotak Emerging Equity": ["SBI Life", "Voltas", "Polycab", "Aurobindo Pharma", "Persistent Systems", "Coforge", "Federal Bank", "UNO Minda", "Bharat Forge", "Max Healthcare"],
    "ICICI Pru Technology": ["Infosys", "TCS", "HCLTech", "Tech Mahindra", "Wipro", "LTIMindtree", "Persistent Systems", "Oracle Financial", "Coforge", "Mphasis"],
    "Nippon India Small Cap": ["HDFC Bank", "SBI", "L&T Finance", "Cholamandalam", "KPIT", "Crompton", "Ratnamani", "Astra Microwave", "KEC International", "Sonata Software"],
    "Quant Small Cap": ["Jio Financial", "Aurobindo Pharma", "Adani Power", "SJVN", "IRB Infra", "Gujarat Gas", "Axis Bank", "L&T", "REC", "PNB"],
    "DSP Midcap": ["Cummins", "Bharat Forge", "Voltas", "Lupin", "PI Industries", "Coromandel", "Trent", "Federal Bank", "Page Industries", "Astral"],
    "UTI Nifty 50 Index": ["HDFC Bank", "Reliance Industries", "ICICI Bank", "Infosys", "TCS", "ITC", "Larsen & Toubro", "Axis Bank", "Kotak Mahindra Bank", "HUL"],
    "Axis Midcap": ["Trent", "Aarti Industries", "Astral", "Max Healthcare", "Page Industries", "Dixon", "Polycab", "Persistent Systems", "Lupin", "Bharti Hexacom"],
    "Motilal Oswal Midcap": ["Persistent Systems", "Coforge", "Trent", "Kalyan Jewellers", "Polycab", "Voltas", "Cholamandalam", "Aurobindo Pharma", "Supreme Industries", "UNO Minda"],
    "Canara Robeco Equity Hybrid": ["HDFC Bank", "ICICI Bank", "Reliance Industries", "Infosys", "Larsen & Toubro", "SBI", "TCS", "ITC", "Kotak Mahindra Bank", "Bharti Airtel"],
    "HDFC Balanced Advantage": ["HDFC Bank", "ICICI Bank", "Reliance Industries", "Infosys", "Larsen & Toubro", "Axis Bank", "TCS", "SBI", "ITC", "Bajaj Finance"],
    "ICICI Pru Balanced Advantage": ["HDFC Bank", "Reliance Industries", "ICICI Bank", "Infosys", "TCS", "Axis Bank", "Larsen & Toubro", "ITC", "SBI", "Kotak Mahindra Bank"],
    "SBI Equity Hybrid": ["HDFC Bank", "ICICI Bank", "Reliance Industries", "Infosys", "TCS", "Larsen & Toubro", "SBI", "Axis Bank", "ITC", "HUL"],
    "Mirae Asset Emerging Bluechip": ["HDFC Bank", "ICICI Bank", "Infosys", "Reliance Industries", "Larsen & Toubro", "TCS", "Axis Bank", "Bajaj Finance", "Kotak Mahindra Bank", "Bharti Airtel"],
}


def _normalize(name: str) -> str:
    return " ".join("".join(ch.lower() if ch.isalnum() else " " for ch in name).split())


def _match_canonical_fund(name: str) -> str | None:
    target = _normalize(name)
    for canonical in FUND_HOLDINGS:
        c = _normalize(canonical)
        if c in target or target in c:
            return canonical
    return None


async def check_overlap(args: dict[str, Any], session_id: str) -> dict[str, Any]:
    try:
        parsed = get_parsed(session_id)
        holdings = parsed.get("holdings", [])
        if not holdings:
            return {"error": "No parsed holdings found. Call parse_portfolio first."}

        matched: list[str] = []
        for holding in holdings:
            canonical = _match_canonical_fund(str(holding.get("fund_name", "")))
            if canonical and canonical not in matched:
                matched.append(canonical)

        if len(matched) < 2:
            return {
                "pairs": [],
                "top_duplicates": [],
                "concentration_score": 0,
                "warnings": ["Need at least two recognizable funds to compute overlap."],
            }

        pair_results: list[dict[str, Any]] = []
        overlap_values: list[float] = []

        for fund_a, fund_b in combinations(matched, 2):
            set_a = set(FUND_HOLDINGS[fund_a])
            set_b = set(FUND_HOLDINGS[fund_b])
            union = set_a | set_b
            inter = set_a & set_b
            pct = 0.0 if not union else round(100.0 * len(inter) / len(union), 2)
            overlap_values.append(pct)
            pair_results.append({"fund_a": fund_a, "fund_b": fund_b, "overlap_pct": pct})

        all_stocks: list[str] = []
        for fund in matched:
            all_stocks.extend(FUND_HOLDINGS[fund])

        counts = Counter(all_stocks)
        top_duplicates = [
            {"stock": stock, "count": count}
            for stock, count in counts.most_common()
            if count > 1
        ][:10]

        concentration_score = int(round(sum(overlap_values) / len(overlap_values))) if overlap_values else 0

        return {
            "pairs": pair_results,
            "top_duplicates": top_duplicates,
            "concentration_score": concentration_score,
            "funds_used": matched,
        }
    except Exception as exc:
        return {"error": f"Failed to check overlap: {str(exc)}"}
