from __future__ import annotations

from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request, Response, UploadFile
from fastapi.responses import JSONResponse

from backend.core.agent import TAX_BRIDGE_MODEL, run_agent
from backend.models import PortfolioAnalyzeRequest
from backend.store import create_session, get_file, get_parsed, get_tool_data
from backend.tools.tax_bridge import calculate_mf_tax
from backend.tools.registry import PORTFOLIO_TOOLS

router = APIRouter(prefix="/api/portfolio", tags=["portfolio"])


@router.post("/upload")
async def upload_portfolio(file: UploadFile, response: Response) -> dict:
    filename = (file.filename or "").lower()
    content_type = (file.content_type or "").lower()

    is_pdf = filename.endswith(".pdf") or "pdf" in content_type
    is_csv = (
        filename.endswith(".csv") or "csv" in content_type or "text" in content_type
    )

    if not (is_pdf or is_csv):
        raise HTTPException(
            status_code=400, detail="Only PDF and CSV files are supported"
        )

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    session_id = str(uuid4())
    file_type = "pdf" if is_pdf else "csv"
    create_session(session_id, file_bytes, file_type)

    response.headers["X-Session-ID"] = session_id
    return {"session_id": session_id}


@router.post("/analyze")
async def analyze_portfolio(payload: PortfolioAnalyzeRequest, request: Request):
    session_id = payload.session_id
    request.state.session_id = session_id

    file_bytes, _ = get_file(session_id)
    if not file_bytes:
        raise HTTPException(status_code=404, detail="Session not found or file missing")

    base_prompt = (
        "You are FinSight, an AI Money Mentor for Indian retail investors.\n"
        "A user has uploaded their CAMS mutual fund statement.\n\n"
        "Investigate in this order:\n"
        "1. parse_portfolio — understand what they hold\n"
        "2. calculate_xirr — assess return quality\n"
        "3. check_overlap — identify redundancy\n"
        "4. check_expense_ratios — flag cost leakage\n"
        "5. calculate_mf_tax — ALWAYS call this. Use redemptions_only=false to show\n"
        "   full tax picture including unrealized gains. Highlight:\n"
        "   - Total tax liability this FY\n"
        "   - LTCG headroom remaining before March 31 (tax-free booking opportunity)\n"
        "   - Any loss harvesting moves available\n"
        "6. ask_user — only if risk profile or investment horizon is missing\n\n"
        "Final response must include a dedicated TAX IMPACT section with:\n"
        "- Current FY tax liability in ₹\n"
        "- One specific tax action they can take before March 31\n"
        "- Whether switching to direct plans (if on regular) changes their tax timing\n\n"
        "Be specific with ₹ amounts. Use LTCG/STCG terminology correctly.\n"
        "Keep total response under 500 words.\n"
        "Disclaimer: Not SEBI-registered advice."
    )

    user_message = base_prompt
    if payload.clarification:
        user_message += f"\n\nUser clarification: {payload.clarification}"

    result = await run_agent(
        session_id=session_id,
        user_message=user_message,
        tools=PORTFOLIO_TOOLS,
        model=TAX_BRIDGE_MODEL,
        workflow="portfolio",
    )

    tool_call_log = result.get("tool_call_log", [])
    print("[portfolio] tool_call_log:", tool_call_log)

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

    return {
        "analysis": result.get("result", ""),
        "tool_call_log": tool_call_log,
        "session_id": session_id,
    }


@router.get("/data/{session_id}")
async def portfolio_data(session_id: str, request: Request) -> dict:
    request.state.session_id = session_id

    parsed = get_parsed(session_id)
    tool_data = get_tool_data(session_id)
    if not parsed:
        raise HTTPException(status_code=404, detail="Parsed portfolio data not found")

    tax_data = calculate_mf_tax(session_id, redemptions_only=False)

    return {
        "session_id": session_id,
        "holdings": parsed.get("holdings", []),
        "warnings": parsed.get("warnings", []),
        "xirr": tool_data.get("xirr", {}),
        "overlap": tool_data.get("overlap", {}),
        "expense": tool_data.get("expense", {}),
        "tax": {
            "total_liability": tax_data.get("total_tax_liability", 0.0),
            "ltcg_headroom": tax_data.get("ltcg_headroom_remaining", 0.0),
            "harvesting_opportunities": tax_data.get("harvesting_opportunities", []),
            "book_gains_suggestions": tax_data.get("book_gains_suggestions", []),
            "realized_ltcg": tax_data.get("realized", {}).get("ltcg", 0.0),
            "realized_stcg": tax_data.get("realized", {}).get("stcg", 0.0),
            "unrealized_ltcg": tax_data.get("unrealized", {}).get("ltcg", 0.0),
            "unrealized_stcg": tax_data.get("unrealized", {}).get("stcg", 0.0),
        },
    }


@router.get("/tax-prefill/{session_id}")
async def portfolio_tax_prefill(session_id: str, request: Request) -> dict:
    request.state.session_id = session_id
    parsed = get_parsed(session_id)
    if not parsed:
        raise HTTPException(status_code=404, detail="Parsed portfolio data not found")

    tax_data = calculate_mf_tax(session_id, redemptions_only=False)
    mf_ltcg_gains = tax_data.get("unrealized", {}).get("ltcg", 0.0) + tax_data.get(
        "realized", {}
    ).get("ltcg", 0.0)
    mf_stcg_gains = tax_data.get("unrealized", {}).get("stcg", 0.0) + tax_data.get(
        "realized", {}
    ).get("stcg", 0.0)

    taxable_ltcg = max(0.0, float(mf_ltcg_gains) - 125000.0)
    mf_ltcg_tax = taxable_ltcg * 0.125
    mf_stcg_tax = max(0.0, float(mf_stcg_gains)) * 0.20

    return {
        "mf_ltcg_gains": round(float(mf_ltcg_gains), 2),
        "mf_stcg_gains": round(float(mf_stcg_gains), 2),
        "mf_ltcg_tax": round(mf_ltcg_tax, 2),
        "mf_stcg_tax": round(mf_stcg_tax, 2),
        "note": "Pre-filled from your CAMS portfolio analysis",
    }
