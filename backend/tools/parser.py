from __future__ import annotations

import io
import math
import re
from collections import defaultdict
from typing import Any

import pandas as pd
import pdfplumber

from backend.store import get_file, save_parsed


CSV_EXPECTED_COLUMNS = {
    "Fund Name",
    "ISIN",
    "Transaction Date",
    "Transaction Type",
    "Amount",
    "Units",
    "NAV",
    "Units Balance",
    "Closing Balance",
}


def _to_float(value: Any) -> float:
    if value is None:
        return 0.0
    if isinstance(value, float) and math.isnan(value):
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


def _parse_csv(file_bytes: bytes) -> tuple[list[dict[str, Any]], list[str]]:
    warnings: list[str] = []
    df = pd.read_csv(io.BytesIO(file_bytes), keep_default_na=False)

    missing = CSV_EXPECTED_COLUMNS - set(df.columns)
    if missing:
        warnings.append(f"CSV missing expected columns: {sorted(missing)}")

    records: list[dict[str, Any]] = []
    for _, row in df.iterrows():
        records.append(
            {
                "fund_name": str(row.get("Fund Name", "")).strip(),
                "isin": str(row.get("ISIN", "")).strip(),
                "date": str(row.get("Transaction Date", "")).strip(),
                "type": str(row.get("Transaction Type", "")).strip(),
                "amount": _to_float(row.get("Amount", 0.0)),
                "units": _to_float(row.get("Units", 0.0)),
                "nav": _to_float(row.get("NAV", 0.0)),
                "units_balance": _to_float(row.get("Units Balance", 0.0)),
                "closing_balance": _to_float(row.get("Closing Balance", 0.0)),
            }
        )

    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    isins: dict[str, str] = {}
    for rec in records:
        grouped[rec["fund_name"]].append(rec)
        if rec["isin"]:
            isins[rec["fund_name"]] = rec["isin"]

    holdings: list[dict[str, Any]] = []
    for fund_name, txns in grouped.items():
        latest = txns[-1]
        units = latest.get("units_balance", 0.0)
        if not units:
            units = sum(t.get("units", 0.0) for t in txns)
        nav = latest.get("nav", 0.0)
        current_value = units * nav
        holdings.append(
            {
                "fund_name": fund_name,
                "isin": isins.get(fund_name, ""),
                "units": round(units, 4),
                "current_nav": round(nav, 4),
                "current_value": round(current_value, 2),
                "transactions": txns,
            }
        )

    return holdings, warnings


def _parse_pdf(file_bytes: bytes) -> tuple[list[dict[str, Any]], list[str]]:
    warnings: list[str] = []
    lines: list[str] = []

    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ""
            lines.extend([ln.strip() for ln in text.splitlines() if ln.strip()])

    if not lines:
        return [], ["PDF text extraction failed or no text found"]

    fund_line_pattern = re.compile(
        r"(?i)(fund|scheme|equity|hybrid|index|cap|midcap|small cap|bluechip)"
    )
    txn_pattern = re.compile(
        r"(?P<date>\d{1,2}[/-](?:[A-Za-z]{3}|\d{1,2})[/-]\d{2,4})\s+"
        r"(?P<type>[A-Za-z /-]+?)\s+"
        r"(?P<amount>-?\d[\d,]*\.?\d*)\s+"
        r"(?P<units>-?\d[\d,]*\.?\d*)\s+"
        r"(?P<nav>-?\d[\d,]*\.?\d*)"
    )

    grouped: dict[str, list[dict[str, Any]]] = defaultdict(list)
    current_fund = "Unknown Fund"

    for line in lines:
        maybe_txn = txn_pattern.search(line)
        if maybe_txn:
            txn = {
                "fund_name": current_fund,
                "isin": "",
                "date": maybe_txn.group("date"),
                "type": maybe_txn.group("type").strip(),
                "amount": _to_float(maybe_txn.group("amount")),
                "units": _to_float(maybe_txn.group("units")),
                "nav": _to_float(maybe_txn.group("nav")),
                "units_balance": 0.0,
                "closing_balance": 0.0,
            }
            grouped[current_fund].append(txn)
            continue

        if fund_line_pattern.search(line) and len(line) > 8:
            current_fund = line

    if not grouped:
        warnings.append(
            "No transactions matched CAMS PDF row pattern. Returning empty holdings."
        )

    holdings: list[dict[str, Any]] = []
    for fund_name, txns in grouped.items():
        units = sum(t.get("units", 0.0) for t in txns)
        nav = txns[-1].get("nav", 0.0)
        current_value = units * nav
        holdings.append(
            {
                "fund_name": fund_name,
                "isin": "",
                "units": round(units, 4),
                "current_nav": round(nav, 4),
                "current_value": round(current_value, 2),
                "transactions": txns,
            }
        )

    if not holdings:
        warnings.append(
            "PDF parsing produced no holdings. Verify CAMS format compatibility."
        )

    return holdings, warnings


async def parse_portfolio(args: dict[str, Any], session_id: str) -> dict[str, Any]:
    try:
        file_bytes, file_type = get_file(session_id)
        if not file_bytes:
            return {"error": "No uploaded file found for session"}

        ftype = (file_type or "").lower()

        if "pdf" in ftype:
            holdings, warnings = _parse_pdf(file_bytes)
        elif "csv" in ftype or "text" in ftype:
            holdings, warnings = _parse_csv(file_bytes)
        else:
            if file_bytes[:4] == b"%PDF":
                holdings, warnings = _parse_pdf(file_bytes)
            else:
                try:
                    holdings, warnings = _parse_csv(file_bytes)
                except Exception:
                    return {"error": f"Unsupported file type: {file_type}"}

        payload = {
            "holdings": holdings,
            "warnings": warnings,
        }
        save_parsed(session_id, payload)
        return payload
    except Exception as exc:
        return {"error": f"Failed to parse portfolio: {str(exc)}"}
