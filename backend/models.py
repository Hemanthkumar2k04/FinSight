from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class PortfolioAnalyzeRequest(BaseModel):
    session_id: str
    clarification: str | None = None


class TaxAnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    session_id: str
    clarification: str | None = None
    salary_input: dict[str, Any] | None = None


class UploadResponse(BaseModel):
    session_id: str


class ClarificationResponse(BaseModel):
    status: str = "needs_clarification"
    question: str


class PortfolioAnalyzeResponse(BaseModel):
    analysis: str
    tool_call_log: list[dict[str, Any]]
    session_id: str


class TaxAnalyzeResponse(BaseModel):
    analysis: str
    regime_comparison: dict[str, Any]
    missed_deductions: list[dict[str, Any]]
    tool_call_log: list[dict[str, Any]]


class ErrorResponse(BaseModel):
    error: str
    details: str | None = None


class HealthResponse(BaseModel):
    status: str = Field(default="ok")
    model: str
