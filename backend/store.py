from __future__ import annotations

from copy import deepcopy
from typing import Any

sessions: dict[str, dict[str, Any]] = {}


def _ensure_session(session_id: str) -> dict[str, Any]:
    if session_id not in sessions:
        sessions[session_id] = {
            "file_bytes": b"",
            "file_type": "",
            "parsed": {},
            "tax_input": {},
            "tool_data": {
                "xirr": {},
                "overlap": {},
                "expense": {},
                "tax": {},
            },
            "agent_state": {
                "portfolio": {
                    "messages": [],
                    "tool_call_log": [],
                    "pending_clarification": None,
                },
                "tax": {
                    "messages": [],
                    "tool_call_log": [],
                    "pending_clarification": None,
                },
            },
        }
    return sessions[session_id]


def create_session(session_id: str, file_bytes: bytes, file_type: str) -> None:
    session = _ensure_session(session_id)
    session["file_bytes"] = file_bytes
    session["file_type"] = file_type.lower()


def get_file(session_id: str) -> tuple[bytes, str]:
    session = sessions.get(session_id)
    if not session:
        return b"", ""
    return session.get("file_bytes", b""), session.get("file_type", "")


def save_parsed(session_id: str, data: dict[str, Any]) -> None:
    session = _ensure_session(session_id)
    session["parsed"] = deepcopy(data)


def get_parsed(session_id: str) -> dict[str, Any]:
    session = sessions.get(session_id)
    if not session:
        return {}
    return deepcopy(session.get("parsed", {}))


def save_tax_input(session_id: str, data: dict[str, Any]) -> None:
    session = _ensure_session(session_id)
    session["tax_input"] = deepcopy(data)


def get_tax_input(session_id: str) -> dict[str, Any]:
    session = sessions.get(session_id)
    if not session:
        return {}
    return deepcopy(session.get("tax_input", {}))


def save_tool_data(session_id: str, key: str, data: dict[str, Any]) -> None:
    session = _ensure_session(session_id)
    session.setdefault("tool_data", {})[key] = deepcopy(data)


def get_tool_data(session_id: str) -> dict[str, Any]:
    session = sessions.get(session_id)
    if not session:
        return {}
    return deepcopy(session.get("tool_data", {}))


def save_agent_state(
    session_id: str,
    workflow: str,
    messages: list[dict[str, Any]],
    tool_call_log: list[dict[str, Any]],
    pending_clarification: dict[str, Any] | None = None,
) -> None:
    session = _ensure_session(session_id)
    state = session.setdefault("agent_state", {}).setdefault(workflow, {})
    state["messages"] = deepcopy(messages)
    state["tool_call_log"] = deepcopy(tool_call_log)
    state["pending_clarification"] = deepcopy(pending_clarification)


def get_agent_state(session_id: str, workflow: str) -> dict[str, Any]:
    session = sessions.get(session_id)
    if not session:
        return {}
    state = session.get("agent_state", {}).get(workflow, {})
    return deepcopy(state)


def clear_pending_clarification(session_id: str, workflow: str) -> None:
    session = _ensure_session(session_id)
    state = session.setdefault("agent_state", {}).setdefault(workflow, {})
    state["pending_clarification"] = None
