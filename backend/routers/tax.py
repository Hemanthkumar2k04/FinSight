from __future__ import annotations

import json

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse

from backend.core.agent import run_agent
from backend.models import TaxAnalyzeRequest
from backend.store import get_tool_data, save_tax_input
from backend.tools.registry import TAX_TOOLS

router = APIRouter(prefix="/api/tax", tags=["tax"])


def _has_required_tax_inputs(tax_input: dict) -> bool:
    """Minimum fields needed to compute a useful old/new regime comparison without follow-up."""

    required = ["basic", "hra_received", "special_allowances"]
    for key in required:
        value = tax_input.get(key)
        if value is None:
            return False
        if isinstance(value, str) and not value.strip():
            return False
    return True


@router.post("/analyze")
async def analyze_tax(payload: TaxAnalyzeRequest, request: Request):
    data = payload.model_dump()
    session_id = data.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id is required")

    request.state.session_id = session_id

    tax_input = data.get("salary_input")
    if not tax_input:
        tax_input = {
            k: v
            for k, v in data.items()
            if k not in {"session_id", "clarification", "salary_input"}
        }

    if not tax_input:
        raise HTTPException(status_code=400, detail="Tax input payload is empty")

    save_tax_input(session_id, tax_input)

    has_required_inputs = _has_required_tax_inputs(tax_input)
    tools_to_use = TAX_TOOLS
    if has_required_inputs:
        # If enough data is already present, prevent unnecessary clarification loops.
        tools_to_use = [
            tool
            for tool in TAX_TOOLS
            if tool.get("function", {}).get("name") != "ask_user"
        ]

    base_prompt = (
        "You are FinSight, an AI tax advisor for Indian salaried professionals. "
        "A user has shared their salary and deduction details for FY2025-26. "
        "Use your tools to: calculate tax under both regimes, identify deduction "
        "gaps, and give a clear recommendation with specific actions. "
        "The structured values provided below are authoritative user inputs for this run. "
        "Use those exact values while reasoning and in your recommendation. "
        "If mf_ltcg_gains or mf_stcg_gains are present, factor them into your "
        "recommendation. LTCG and STCG are taxed at flat rates regardless of regime — "
        "regime choice only affects salary income slabs. Mention this clearly. "
        "Ask follow-up questions only if critical inputs are missing/ambiguous and the tool is available. "
        "Be precise with ₹ amounts. Keep response under 300 words."
    )

    structured_input = json.dumps(tax_input, ensure_ascii=True)

    if payload.clarification:
        user_message = (
            base_prompt
            + f"\n\nStructured tax input:\n{structured_input}"
            + f"\n\nUser clarification: {payload.clarification}"
        )
    else:
        user_message = base_prompt + f"\n\nStructured tax input:\n{structured_input}"

    result = await run_agent(
        session_id=session_id,
        user_message=user_message,
        tools=tools_to_use,
        workflow="tax",
    )

    tool_call_log = result.get("tool_call_log", [])
    print("[tax] tool_call_log:", tool_call_log)

    if result.get("needs_clarification"):
        clarification = result.get("clarification", {})
        return JSONResponse(
            status_code=202,
            content={
                "status": "needs_clarification",
                "clarification": clarification,
            },
        )

    if result.get("error"):
        raise HTTPException(status_code=500, detail=result.get("error"))

    tool_data = get_tool_data(session_id)
    regime_comparison = {
        "old_regime": tool_data.get("old_regime", {}),
        "new_regime": tool_data.get("new_regime", {}),
    }
    missed_deductions = tool_data.get("deduction_gaps", {}).get("gaps", [])

    return {
        "analysis": result.get("result", ""),
        "regime_comparison": regime_comparison,
        "missed_deductions": missed_deductions,
        "tool_call_log": tool_call_log,
    }
