from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from backend.config import MODEL
from backend.routers.portfolio import router as portfolio_router
from backend.routers.tax import router as tax_router

app = FastAPI(title="FinSight Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_tracking_header(request: Request, call_next):
    response = await call_next(request)
    session_id = getattr(request.state, "session_id", None)
    if session_id:
        response.headers["X-Session-ID"] = session_id
    return response


@app.get("/health")
async def health() -> dict:
    return {
        "status": "ok",
        "model": MODEL,
    }


app.include_router(portfolio_router)
app.include_router(tax_router)
