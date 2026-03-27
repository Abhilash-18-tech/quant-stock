"""Risk router: VaR estimation and stress testing."""
import time
from typing import List

from fastapi import APIRouter, HTTPException
import numpy as np

from models import VarRequest, VarResponse, StressTestRequest, StressTestResponse
from quantum.qmc import compute_var_quantum
from classical.fallback import compute_var_classical
from classical.preprocess import generate_synthetic_returns

router = APIRouter()

# ── Stress-test scenarios ──────────────────────────────────────────────────────
SCENARIOS = {
    "2008_crash":  {"equity": -0.45, "bonds": 0.08,  "commodity": -0.30},
    "covid_crash": {"equity": -0.34, "bonds": 0.12,  "commodity": -0.25},
    "rate_hike":   {"equity": -0.15, "bonds": -0.18, "commodity":  0.05},
    "dot_com":     {"equity": -0.49, "bonds": 0.15,  "commodity": -0.10},
}

RECOVERY_DAYS = {
    "2008_crash":  847,
    "covid_crash": 148,
    "rate_hike":   210,
    "dot_com":     925,
}

# Simplified asset-class mapping for demo
def _shock_for_ticker(ticker: str, scenario: dict) -> float:
    t = ticker.upper()
    if t in {"JPM", "GS", "BAC", "C"}:
        return scenario["equity"] * 1.3   # financials hit harder
    if t in {"XOM", "CVX", "CL"}:
        return scenario["commodity"]
    return scenario["equity"]


# ── /risk/var ──────────────────────────────────────────────────────────────────

@router.post("/var", response_model=VarResponse)
async def var_endpoint(request: VarRequest) -> VarResponse:
    returns_df = generate_synthetic_returns(
        n_assets=len(request.assets), n_days=request.lookback_days
    )
    returns = returns_df.values
    weights = np.array(request.weights)

    # Always run classical
    t0 = time.time()
    cl = compute_var_classical(returns, weights, confidence=request.confidence)
    classical_ms = int((time.time() - t0) * 1000)

    if request.use_quantum:
        t1 = time.time()
        qu = compute_var_quantum(returns, weights, confidence=request.confidence)
        quantum_ms = int((time.time() - t1) * 1000)
        ratio = quantum_ms / max(classical_ms, 1)
        label = f"Quantum result: {ratio:.1f}x compute cost — quadratically better scaling"
        return VarResponse(
            var_95=qu["var_95"],
            var_99=qu["var_99"],
            cvar_95=qu["cvar_95"],
            source="quantum",
            quantum_ms=quantum_ms,
            classical_ms=classical_ms,
            speedup_label=label,
        )

    return VarResponse(
        var_95=cl["var_95"],
        var_99=cl["var_99"],
        cvar_95=cl["cvar_95"],
        source="classical",
        classical_ms=classical_ms,
    )


# ── /risk/stress-test ──────────────────────────────────────────────────────────

@router.post("/stress-test", response_model=StressTestResponse)
async def stress_test_endpoint(request: StressTestRequest) -> StressTestResponse:
    scenario = SCENARIOS.get(request.scenario)
    if not scenario:
        raise HTTPException(status_code=400, detail=f"Unknown scenario: {request.scenario}")

    shocks = np.array([_shock_for_ticker(a, scenario) for a in request.assets])
    weights = np.array(request.weights)

    portfolio_loss_pct = float(np.dot(weights, shocks) * 100)

    asset_losses = shocks * 100
    worst_idx = int(np.argmin(asset_losses))  # most negative
    worst_asset = request.assets[worst_idx]
    worst_asset_loss_pct = float(asset_losses[worst_idx])

    recovery_days = RECOVERY_DAYS.get(request.scenario, 365)

    return StressTestResponse(
        scenario=request.scenario,
        portfolio_loss_pct=round(portfolio_loss_pct, 2),
        worst_asset=worst_asset,
        worst_asset_loss_pct=round(worst_asset_loss_pct, 2),
        recovery_days_estimate=recovery_days,
    )
