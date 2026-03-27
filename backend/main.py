"""FastAPI application entry point for the Antigravity Quantum Risk Engine."""
import asyncio

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import risk, optimize

app = FastAPI(
    title="Antigravity Quantum Risk Engine",
    description="Real-time portfolio risk via simulated quantum algorithms.",
    version="0.1.0",
)

# Allow the Vite dev server (port 5173) to call the API during development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(risk.router, prefix="/risk", tags=["Risk"])
app.include_router(optimize.router, prefix="/optimize", tags=["Optimization"])


@app.get("/health", summary="Health check")
async def health() -> dict:
    return {
        "status": "ok",
        "quantum_backend": "aer_simulator",
        "version": "0.1.0",
    }


@app.get("/data/sample-portfolio", summary="Default 5-asset portfolio")
async def sample_portfolio() -> dict:
    return {
        "assets": ["AAPL", "GOOG", "MSFT", "JPM", "GS"],
        "weights": [0.25, 0.20, 0.20, 0.20, 0.15],
    }


@app.on_event("startup")
async def startup_event() -> None:
    await asyncio.sleep(0)  # placeholder for any async init
