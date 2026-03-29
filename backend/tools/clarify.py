from __future__ import annotations

from typing import Any


async def ask_user(args: dict[str, Any], session_id: str) -> dict[str, Any]:
    reason = str(args.get("reason", "Need more details for accurate guidance."))
    questions = args.get("questions", [])
    if not questions:
        # Fallback if the agent doesn't provide questions properly
        questions = [
            {
                "question": args.get("question", "Could you share a bit more context?"),
                "options": ["Yes", "No"],
            }
        ]
    return {
        "__type__": "clarification",
        "reason": reason,
        "questions": questions,
    }
