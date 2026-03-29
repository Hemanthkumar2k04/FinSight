# FinSight: AI Money Mentor for India

FinSight is an AI-first personal finance assistant designed for Indian retail investors. It helps users understand mutual fund portfolios, compare tax regimes, and take action using clear, rupee-specific guidance.

## What It Does

FinSight provides two integrated workflows:

1. Portfolio X-Ray

- Accepts CAMS portfolio statements (CSV or PDF).
- Parses holdings and transaction history.
- Calculates portfolio return quality (XIRR).
- Detects overlap and concentration risks.
- Estimates expense drag and cost leakage.
- Computes mutual fund tax impact (LTCG/STCG, liability, headroom, harvesting signals).
- Generates an AI summary with actionable recommendations.

2. Tax Wizard

- Accepts salaried income and deduction inputs.
- Compares old vs new tax regimes for FY 2025-26.
- Identifies deduction gaps and optimization opportunities.
- Optionally imports MF capital gains from Portfolio X-Ray.
- Produces AI tax guidance with regime recommendation and next steps.

## Features

- AI agent workflow with controlled tool calling (not free-form arithmetic).
- Clarification loop: the assistant can ask targeted follow-up questions when context is missing.
- Deterministic tax calculations for reliability.
- Portfolio-tax bridge: portfolio gains flow directly into tax analysis.
- Session-aware analysis with tool call logging for transparency.
- Indian context built-in: LTCG/STCG treatment, deduction sections (80C, 80D, 80CCD(1B), 24B), HRA context.
- Interactive frontend with upload, dashboards, regime comparison, deduction gaps, and AI insights.

## Architecture

### System Overview

FinSight is a full-stack application with three major layers:

1. Frontend (React + Vite)

- Handles file upload, form capture, visual dashboards, and clarifications.
- Calls backend APIs through Axios.
- Renders analysis, tax comparison, and tool logs.

2. Backend API (FastAPI)

- Exposes REST endpoints for portfolio and tax workflows.
- Manages session lifecycle and in-memory state.
- Orchestrates AI tool-use loops and deterministic compute modules.

3. AI + Tooling Runtime

- Uses OpenRouter-compatible chat completions.
- Executes curated tool registry functions.
- Blends deterministic outputs with natural-language reasoning.

### High-Level Data Flow

1. User uploads CAMS file.
2. Backend creates session and stores bytes/type.
3. Portfolio agent runs with ordered tools:

- parse_portfolio
- calculate_xirr
- check_overlap
- check_expense_ratios
- calculate_mf_tax
- ask_user (if needed)

4. Portfolio data API returns normalized metrics for dashboard rendering.
5. Tax prefill API maps portfolio gains into tax wizard defaults.
6. Tax agent runs with tools:

- calculate_old_regime
- calculate_new_regime
- find_deduction_gaps
- ask_user (if needed)

7. Frontend presents regime comparison, deduction gaps, and AI analysis.

### Backend Components

- main.py
  - FastAPI app bootstrap, CORS, health endpoint, router mounting.

- routers/portfolio.py
  - Upload endpoint.
  - Portfolio analyze endpoint (AI tool loop).
  - Portfolio data endpoint (dashboard payload).
  - Tax prefill endpoint from portfolio-derived gains.

- routers/tax.py
  - Tax analyze endpoint.
  - Handles clarification-driven continuation.

- core/agent.py
  - Generic tool-use loop for LLM calls.
  - Maintains conversation + tool-call state per workflow.
  - Supports model override for specialized workflows.

- tools/registry.py
  - Declares tool schemas for portfolio and tax workflows.
  - Dispatches tool calls and persists tool outputs.

- tools/parser.py
  - Parses CAMS CSV/PDF into normalized holdings + transactions.

- tools/xirr.py, overlap.py, expense.py
  - Deterministic analytics for return quality, overlap risk, and cost drag.

- tools/tax_bridge.py
  - MF capital gains engine (FIFO lot logic).
  - Realized/unrealized LTCG/STCG buckets.
  - Liability computation, headroom, harvesting and booking suggestions.

- tools/tax_engine.py
  - Old vs new regime computation.
  - Deduction-aware tax outputs and gap detection.

- store.py
  - In-memory session store.
  - Persists uploaded files, parsed data, tax input, tool outputs, and agent state.

### Frontend Components

- App shell and routing
  - Tab-based flow: Portfolio X-Ray and Tax Wizard.

- Portfolio UI
  - Upload zone, loading states, dashboard cards/charts, tax impact panel.

- Tax UI
  - Income and deduction form, imported MF gains panel, regime comparison, deduction gaps, AI analysis.

- Shared UI
  - Clarification modal, error boundary, agent tool log.

- API client
  - Encapsulates backend calls:
    - upload portfolio
    - analyze portfolio
    - fetch portfolio data
    - prefill tax from portfolio
    - analyze tax
    - health

### AI and Reliability Strategy

- LLM is used for orchestration and explanations.
- Financial arithmetic is handled by deterministic Python tools.
- Tool call logs are surfaced for auditability.
- Clarification prompts prevent low-confidence assumptions.

### Current Runtime Model Design

- Default model from environment variable MODEL.
- Optional dedicated model for portfolio-tax bridge via TAX_BRIDGE_MODEL.

## API Surface Summary

- GET /health
- POST /api/portfolio/upload
- POST /api/portfolio/analyze
- GET /api/portfolio/data/{session_id}
- GET /api/portfolio/tax-prefill/{session_id}
- POST /api/tax/analyze

## Tech Stack

- Frontend: React 18, Vite, Tailwind CSS, Axios, Framer Motion
- Backend: FastAPI, Pydantic, Uvicorn
- Data Processing: pandas, pdfplumber
- AI Runtime: OpenAI SDK with OpenRouter-compatible endpoint

## Local Development

1. Backend

- Create environment and install dependencies from pyproject.toml.
- Set environment variables in .env (OPENROUTER_API_KEY, MODEL, optional TAX_BRIDGE_MODEL).
- Run FastAPI server.

2. Frontend

- Install npm dependencies.
- Run Vite development server.

3. Access

- Frontend: http://localhost:5173
- Backend: http://localhost:8000

## Vision

FinSight aims to become the default AI money mentor for India by combining explainable AI guidance with deterministic financial computation and practical tax-aware portfolio intelligence.
