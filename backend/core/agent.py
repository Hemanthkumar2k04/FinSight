from __future__ import annotations

import json
import os
from typing import Any

from openai import OpenAI

from backend.config import (
    MODEL,
    OPENROUTER_API_KEY,
    OPENROUTER_BASE_URL,
    OPENROUTER_HEADERS,
)
from backend.store import clear_pending_clarification, get_agent_state, save_agent_state
from backend.tools.registry import dispatch_tool

PORTFOLIO_MODEL = os.getenv("PORTFOLIO_MODEL", MODEL)
TAX_BRIDGE_MODEL = os.getenv("TAX_BRIDGE_MODEL", "google/gemini-2.5-pro")

client = OpenAI(
    api_key=OPENROUTER_API_KEY,
    base_url=OPENROUTER_BASE_URL,
    default_headers=OPENROUTER_HEADERS,
)


async def run_agent(
    session_id: str,
    user_message: str,
    tools: list[dict[str, Any]],
    model: str | None = None,
    workflow: str = "portfolio",
) -> dict[str, Any]:
    """
    Runs the LLM in a tool-use loop until finish_reason is stop.
    Returns final response text + full tool_call_log for auditability.
    """
    if not OPENROUTER_API_KEY:
        return {
            "error": "OPENROUTER_API_KEY is not configured",
            "result": "",
            "tool_call_log": [],
        }

    previous_state = get_agent_state(session_id, workflow)
    messages = previous_state.get("messages") or []
    tool_call_log = previous_state.get("tool_call_log") or []

    if messages:
        clear_pending_clarification(session_id, workflow)
        messages.append({"role": "user", "content": user_message})
    else:
        messages = [{"role": "user", "content": user_message}]

    model = model or PORTFOLIO_MODEL

    while True:
        response = client.chat.completions.create(
            model=model,
            max_tokens=4096,
            tools=tools,
            tool_choice="auto",
            messages=messages,
        )

        choice = response.choices[0]

        if choice.finish_reason == "stop":
            final_text = choice.message.content or ""
            save_agent_state(
                session_id,
                workflow,
                messages,
                tool_call_log,
                pending_clarification=None,
            )
            return {
                "result": final_text,
                "tool_call_log": tool_call_log,
            }

        if choice.finish_reason == "tool_calls":
            tool_calls = choice.message.tool_calls or []
            messages.append(
                {
                    "role": "assistant",
                    "content": choice.message.content,
                    "tool_calls": [tc.model_dump() for tc in tool_calls],
                }
            )

            for tc in tool_calls:
                try:
                    args = json.loads(tc.function.arguments or "{}")
                except Exception:
                    args = {}

                tool_result = await dispatch_tool(tc.function.name, args, session_id)

                log_entry = {
                    "tool": tc.function.name,
                    "input": args,
                    "output": tool_result,
                }
                tool_call_log.append(log_entry)

                messages.append(
                    {
                        "role": "tool",
                        "tool_call_id": tc.id,
                        "content": json.dumps(tool_result),
                    }
                )

                if (
                    isinstance(tool_result, dict)
                    and tool_result.get("__type__") == "clarification"
                ):
                    save_agent_state(
                        session_id,
                        workflow,
                        messages,
                        tool_call_log,
                        pending_clarification=tool_result,
                    )
                    return {
                        "result": "",
                        "tool_call_log": tool_call_log,
                        "needs_clarification": True,
                        "clarification": tool_result,
                    }

            save_agent_state(
                session_id,
                workflow,
                messages,
                tool_call_log,
                pending_clarification=None,
            )
            continue

        save_agent_state(
            session_id, workflow, messages, tool_call_log, pending_clarification=None
        )
        return {
            "result": choice.message.content or "",
            "tool_call_log": tool_call_log,
            "warning": f"Unhandled finish_reason: {choice.finish_reason}",
        }
