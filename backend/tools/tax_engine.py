from __future__ import annotations

from typing import Any

from backend.store import get_tax_input


def _num(data: dict[str, Any], key: str, default: float = 0.0) -> float:
    value = data.get(key, default)
    if value is None:
        return float(default)
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).strip().replace(",", "")
    try:
        return float(text)
    except ValueError:
        return float(default)


def _tax_from_slabs(
    income: float, slabs: list[tuple[float, float | None, float]]
) -> float:
    tax = 0.0
    for lower, upper, rate in slabs:
        if income <= lower:
            continue
        taxed_upto = income if upper is None else min(income, upper)
        if taxed_upto > lower:
            tax += (taxed_upto - lower) * rate
    return max(tax, 0.0)


def _old_regime_slabs(age: int) -> list[tuple[float, float | None, float]]:
    if age >= 80:
        return [
            (0, 500000, 0.0),
            (500000, 1000000, 0.2),
            (1000000, None, 0.3),
        ]
    if age >= 60:
        return [
            (0, 300000, 0.0),
            (300000, 500000, 0.05),
            (500000, 1000000, 0.2),
            (1000000, None, 0.3),
        ]
    return [
        (0, 250000, 0.0),
        (250000, 500000, 0.05),
        (500000, 1000000, 0.2),
        (1000000, None, 0.3),
    ]


def _new_regime_slabs() -> list[tuple[float, float | None, float]]:
    return [
        (0, 300000, 0.0),
        (300000, 700000, 0.05),
        (700000, 1000000, 0.10),
        (1000000, 1200000, 0.15),
        (1200000, 1500000, 0.20),
        (1500000, None, 0.30),
    ]


def _hra_exemption(data: dict[str, Any]) -> float:
    basic = _num(data, "basic")
    hra_received = _num(data, "hra_received")
    rent_paid = _num(data, "rent_paid")
    city_type = str(data.get("city_type", "metro")).strip().lower()

    salary_component = 0.5 * basic if city_type == "metro" else 0.4 * basic
    rent_component = max(rent_paid - (0.1 * basic), 0.0)
    return max(0.0, min(hra_received, salary_component, rent_component))


def _marginal_rate(income: float) -> float:
    if income > 1000000:
        return 0.30
    if income > 500000:
        return 0.20
    if income > 250000:
        return 0.05
    return 0.0


def _mf_tax_components(data: dict[str, Any]) -> tuple[float, float, float]:
    mf_ltcg_gains = _num(data, "mf_ltcg_gains", 0.0)
    mf_stcg_gains = _num(data, "mf_stcg_gains", 0.0)

    taxable_ltcg = max(0.0, mf_ltcg_gains - 125000.0)
    ltcg_tax = taxable_ltcg * 0.125
    stcg_tax = max(0.0, mf_stcg_gains) * 0.20
    return taxable_ltcg, ltcg_tax, stcg_tax


async def calculate_old_regime(args: dict[str, Any], session_id: str) -> dict[str, Any]:
    try:
        data = get_tax_input(session_id)
        if not data:
            return {"error": "No tax input found for session"}

        deductions = data.get("deductions", {})
        age = int(_num(data, "age", 30))

        basic = _num(data, "basic")
        hra_received = _num(data, "hra_received")
        special_allowances = _num(data, "special_allowances")

        gross_income = basic + hra_received + special_allowances

        d80c = min(_num(deductions, "80c", _num(data, "deduction_80c")), 150000.0)
        d80ccd1b = min(_num(deductions, "80ccd1b", _num(data, "nps")), 50000.0)
        is_senior = age >= 60
        d80d_limit = 50000.0 if is_senior else 25000.0
        d80d = min(_num(deductions, "80d", _num(data, "deduction_80d")), d80d_limit)
        d24b = min(_num(deductions, "24b", _num(data, "home_loan_interest")), 200000.0)

        standard_deduction = 50000.0
        hra_exemption = _hra_exemption(data)

        total_deductions = (
            standard_deduction + d80c + d80d + d80ccd1b + d24b + hra_exemption
        )
        taxable_income = max(gross_income - total_deductions, 0.0)

        tax = _tax_from_slabs(taxable_income, _old_regime_slabs(age))
        rebate = min(tax, 12500.0) if taxable_income <= 500000 else 0.0
        tax_after_rebate = max(tax - rebate, 0.0)
        taxable_ltcg, mf_ltcg_tax, mf_stcg_tax = _mf_tax_components(data)
        mf_tax_total = mf_ltcg_tax + mf_stcg_tax

        cess = (tax_after_rebate + mf_tax_total) * 0.04
        net_tax = tax_after_rebate + mf_tax_total + cess
        effective_rate = (net_tax / gross_income * 100.0) if gross_income > 0 else 0.0

        return {
            "gross_income": round(gross_income, 2),
            "total_deductions": round(total_deductions, 2),
            "taxable_income": round(taxable_income, 2),
            "tax": round(tax, 2),
            "rebate": round(rebate, 2),
            "cess": round(cess, 2),
            "mf_tax": {
                "mf_ltcg_gains": round(_num(data, "mf_ltcg_gains", 0.0), 2),
                "mf_stcg_gains": round(_num(data, "mf_stcg_gains", 0.0), 2),
                "taxable_ltcg": round(taxable_ltcg, 2),
                "ltcg_tax": round(mf_ltcg_tax, 2),
                "stcg_tax": round(mf_stcg_tax, 2),
                "total": round(mf_tax_total, 2),
            },
            "net_tax": round(net_tax, 2),
            "effective_rate": round(effective_rate, 2),
        }
    except Exception as exc:
        return {"error": f"Old regime calculation failed: {str(exc)}"}


async def calculate_new_regime(args: dict[str, Any], session_id: str) -> dict[str, Any]:
    try:
        data = get_tax_input(session_id)
        if not data:
            return {"error": "No tax input found for session"}

        basic = _num(data, "basic")
        hra_received = _num(data, "hra_received")
        special_allowances = _num(data, "special_allowances")

        gross_income = basic + hra_received + special_allowances
        standard_deduction = 75000.0
        taxable_income = max(gross_income - standard_deduction, 0.0)

        tax = _tax_from_slabs(taxable_income, _new_regime_slabs())
        rebate = min(tax, 25000.0) if taxable_income <= 1200000 else 0.0
        tax_after_rebate = max(tax - rebate, 0.0)
        taxable_ltcg, mf_ltcg_tax, mf_stcg_tax = _mf_tax_components(data)
        mf_tax_total = mf_ltcg_tax + mf_stcg_tax

        cess = (tax_after_rebate + mf_tax_total) * 0.04
        net_tax = tax_after_rebate + mf_tax_total + cess
        effective_rate = (net_tax / gross_income * 100.0) if gross_income > 0 else 0.0

        return {
            "gross_income": round(gross_income, 2),
            "total_deductions": round(standard_deduction, 2),
            "taxable_income": round(taxable_income, 2),
            "tax": round(tax, 2),
            "rebate": round(rebate, 2),
            "cess": round(cess, 2),
            "mf_tax": {
                "mf_ltcg_gains": round(_num(data, "mf_ltcg_gains", 0.0), 2),
                "mf_stcg_gains": round(_num(data, "mf_stcg_gains", 0.0), 2),
                "taxable_ltcg": round(taxable_ltcg, 2),
                "ltcg_tax": round(mf_ltcg_tax, 2),
                "stcg_tax": round(mf_stcg_tax, 2),
                "total": round(mf_tax_total, 2),
            },
            "net_tax": round(net_tax, 2),
            "effective_rate": round(effective_rate, 2),
        }
    except Exception as exc:
        return {"error": f"New regime calculation failed: {str(exc)}"}


async def find_deduction_gaps(args: dict[str, Any], session_id: str) -> dict[str, Any]:
    try:
        data = get_tax_input(session_id)
        if not data:
            return {"error": "No tax input found for session"}

        deductions = data.get("deductions", {})
        gross_income = (
            _num(data, "basic")
            + _num(data, "hra_received")
            + _num(data, "special_allowances")
        )
        slab_rate = _marginal_rate(gross_income)

        gaps: list[dict[str, Any]] = []

        current_80c = min(
            _num(deductions, "80c", _num(data, "deduction_80c")), 150000.0
        )
        if current_80c < 150000:
            gap = 150000.0 - current_80c
            gaps.append(
                {
                    "name": "Section 80C",
                    "current_usage": round(current_80c, 2),
                    "max_limit": 150000.0,
                    "gap": round(gap, 2),
                    "potential_saving_rs": round(gap * slab_rate, 2),
                    "action_text": "Increase 80C investments (EPF/ELSS/PPF/life insurance) up to limit.",
                }
            )

        current_nps = min(_num(deductions, "80ccd1b", _num(data, "nps")), 50000.0)
        if current_nps == 0 and gross_income > 600000:
            gaps.append(
                {
                    "name": "Section 80CCD(1B) NPS",
                    "current_usage": 0.0,
                    "max_limit": 50000.0,
                    "gap": 50000.0,
                    "potential_saving_rs": round(50000.0 * slab_rate, 2),
                    "action_text": "Contribute up to ₹50,000 to NPS for additional deduction.",
                }
            )

        age = int(_num(data, "age", 30))
        limit_80d = 50000.0 if age >= 60 else 25000.0
        current_80d = min(
            _num(deductions, "80d", _num(data, "deduction_80d")), limit_80d
        )
        if current_80d < limit_80d:
            gap = limit_80d - current_80d
            gaps.append(
                {
                    "name": "Section 80D",
                    "current_usage": round(current_80d, 2),
                    "max_limit": limit_80d,
                    "gap": round(gap, 2),
                    "potential_saving_rs": round(gap * slab_rate, 2),
                    "action_text": "Use health insurance premium deductions up to allowed limit.",
                }
            )

        rent_paid = _num(data, "rent_paid")
        hra_claimed = bool(data.get("hra_claimed", False))
        if rent_paid > 0 and not hra_claimed:
            est_gap = _hra_exemption(data)
            gaps.append(
                {
                    "name": "HRA Exemption",
                    "current_usage": 0.0,
                    "max_limit": round(est_gap, 2),
                    "gap": round(est_gap, 2),
                    "potential_saving_rs": round(est_gap * slab_rate, 2),
                    "action_text": "Claim HRA by submitting valid rent proofs under old regime.",
                }
            )

        return {"gaps": gaps}
    except Exception as exc:
        return {"error": f"Failed to find deduction gaps: {str(exc)}"}
