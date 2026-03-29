from __future__ import annotations

from typing import Any

from backend.store import save_tool_data
from backend.tools.clarify import ask_user
from backend.tools.expense import check_expense_ratios
from backend.tools.overlap import check_overlap
from backend.tools.parser import parse_portfolio
from backend.tools.tax_bridge import calculate_mf_tax
from backend.tools.tax_engine import (
    calculate_new_regime,
    calculate_old_regime,
    find_deduction_gaps,
)
from backend.tools.xirr import calculate_xirr

PORTFOLIO_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "parse_portfolio",
            "description": "Parse the uploaded CAMS consolidated statement (PDF or CSV). Returns holdings list with fund name, ISIN, units, current NAV, current value, and full transaction history.",
            "parameters": {
                "type": "object",
                "properties": {"session_id": {"type": "string"}},
                "required": ["session_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "calculate_xirr",
            "description": "Calculate XIRR (annualized return) for the entire portfolio or a specific fund. Use this to assess return quality.",
            "parameters": {
                "type": "object",
                "properties": {
                    "session_id": {"type": "string"},
                    "fund_name": {
                        "type": "string",
                        "description": "Specific fund name or 'all' for portfolio-level XIRR",
                    },
                },
                "required": ["session_id", "fund_name"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "check_overlap",
            "description": "Detect stock-level overlap between funds in the portfolio. Returns pairwise overlap %, top duplicated stocks, and a concentration score. Call this when the portfolio has 3+ funds.",
            "parameters": {
                "type": "object",
                "properties": {"session_id": {"type": "string"}},
                "required": ["session_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "check_expense_ratios",
            "description": "Return expense ratios for all funds, flag high-cost funds (>1%), estimate annual rupee drag, and suggest direct plan equivalents where applicable.",
            "parameters": {
                "type": "object",
                "properties": {"session_id": {"type": "string"}},
                "required": ["session_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "calculate_mf_tax",
            "description": "Calculate LTCG and STCG tax liability from the MF portfolio for current FY (2024-25). Uses post Budget-2024 rates: LTCG 12.5% with ₹1.25L exemption, STCG 20%. Also identifies tax loss harvesting opportunities and tax-free gain booking suggestions. Call this after calculate_xirr when the portfolio has gains or redemptions.",
            "parameters": {
                "type": "object",
                "properties": {
                    "session_id": {"type": "string"},
                    "redemptions_only": {
                        "type": "boolean",
                        "description": "true = only realized gains from actual redemptions. false = include unrealized gains on current holdings too.",
                    },
                },
                "required": ["session_id", "redemptions_only"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "ask_user",
            "description": "Ask the user 2-3 clarifying questions when you need more context to give a better recommendation. Provide multiple options for each question so the user can easily select an answer.",
            "parameters": {
                "type": "object",
                "properties": {
                    "reason": {
                        "type": "string",
                        "description": "Why you need this info",
                    },
                    "questions": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "question": {
                                    "type": "string",
                                    "description": "The question to ask",
                                },
                                "options": {
                                    "type": "array",
                                    "items": {"type": "string"},
                                    "description": "2-4 possible options to choose from",
                                },
                            },
                            "required": ["question", "options"],
                        },
                    },
                },
                "required": ["reason", "questions"],
            },
        },
    },
]

TAX_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "calculate_old_regime",
            "description": "Compute taxable income and tax under old regime with all deductions (80C, 80D, HRA, 24B etc) and applicable slab rates.",
            "parameters": {
                "type": "object",
                "properties": {"session_id": {"type": "string"}},
                "required": ["session_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "calculate_new_regime",
            "description": "Compute taxable income and tax under new regime (FY2025-26 slabs) with only standard deduction of ₹75,000.",
            "parameters": {
                "type": "object",
                "properties": {"session_id": {"type": "string"}},
                "required": ["session_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "find_deduction_gaps",
            "description": "Identify deductions the user is not fully utilizing. Check 80C headroom, NPS 80CCD1B, 80D health insurance, HRA. Return each gap with rupee impact.",
            "parameters": {
                "type": "object",
                "properties": {"session_id": {"type": "string"}},
                "required": ["session_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "ask_user",
            "description": "Ask the user 2-3 clarifying questions when critical info is missing or ambiguous. Provide multiple options for each question.",
            "parameters": {
                "type": "object",
                "properties": {
                    "reason": {"type": "string"},
                    "questions": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "question": {
                                    "type": "string",
                                    "description": "The question to ask",
                                },
                                "options": {
                                    "type": "array",
                                    "items": {"type": "string"},
                                    "description": "2-4 possible options to choose from",
                                },
                            },
                            "required": ["question", "options"],
                        },
                    },
                },
                "required": ["reason", "questions"],
            },
        },
    },
]


async def dispatch_tool(
    tool_name: str, args: dict[str, Any], session_id: str
) -> dict[str, Any]:
    try:
        if tool_name == "parse_portfolio":
            result = await parse_portfolio(args, session_id)
        elif tool_name == "calculate_xirr":
            result = await calculate_xirr(args, session_id)
            save_tool_data(session_id, "xirr", result)
        elif tool_name == "check_overlap":
            result = await check_overlap(args, session_id)
            save_tool_data(session_id, "overlap", result)
        elif tool_name == "check_expense_ratios":
            result = await check_expense_ratios(args, session_id)
            save_tool_data(session_id, "expense", result)
        elif tool_name == "calculate_mf_tax":
            target_session_id = args.get("session_id", session_id)
            result = calculate_mf_tax(
                target_session_id, args.get("redemptions_only", False)
            )
            save_tool_data(session_id, "tax", result)
        elif tool_name == "calculate_old_regime":
            result = await calculate_old_regime(args, session_id)
            save_tool_data(session_id, "old_regime", result)
        elif tool_name == "calculate_new_regime":
            result = await calculate_new_regime(args, session_id)
            save_tool_data(session_id, "new_regime", result)
        elif tool_name == "find_deduction_gaps":
            result = await find_deduction_gaps(args, session_id)
            save_tool_data(session_id, "deduction_gaps", result)
        elif tool_name == "ask_user":
            result = await ask_user(args, session_id)
        else:
            result = {"error": f"Unknown tool: {tool_name}"}

        if not isinstance(result, dict):
            return {"error": "Tool returned non-dict output"}
        return result
    except Exception as exc:
        return {"error": f"Tool dispatch failed: {str(exc)}"}
