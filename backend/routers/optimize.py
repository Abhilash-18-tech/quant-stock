"""Optimize router: portfolio rebalancing via QAOA."""
import numpy as np
from fastapi import APIRouter

from models import RebalanceRequest, RebalanceResponse, TradeAction
from quantum.qaoa import qaoa_rebalance
from classical.preprocess import generate_synthetic_returns

router = APIRouter()


@router.post("/rebalance", response_model=RebalanceResponse)
async def rebalance_endpoint(request: RebalanceRequest) -> RebalanceResponse:
    n_assets = min(len(request.assets), 5)  # QAOA capped at 5 assets for sim speed
    assets = request.assets[:n_assets]
    current_weights = np.array(request.current_weights[:n_assets])

    # Synthetic returns for covariance estimation
    returns_df = generate_synthetic_returns(n_assets=n_assets, n_days=504)
    returns = returns_df.values  # shape (504, n_assets)

    mu = returns.mean(axis=0)        # daily mean returns  shape (n,)
    sigma = np.cov(returns.T)        # daily covariance    shape (n, n)

    result = qaoa_rebalance(
        expected_returns=mu,
        cov_matrix=sigma,
        risk_aversion=request.risk_aversion,
        n_assets=n_assets,
        n_layers=3,
    )

    optimal_weights = np.array(result["weights"])

    trades: list[TradeAction] = []
    for i, asset in enumerate(assets):
        delta = (optimal_weights[i] - current_weights[i]) * 100  # percent
        if abs(delta) < 0.5:
            action = "HOLD"
        elif delta > 0:
            action = "BUY"
        else:
            action = "SELL"
        trades.append(TradeAction(asset=asset, action=action, delta_pct=round(delta, 1)))

    return RebalanceResponse(
        optimal_weights=optimal_weights.tolist(),
        expected_annual_return=result["expected_return"],
        expected_annual_volatility=result["expected_risk"],
        sharpe_ratio=result["sharpe_ratio"],
        trades=trades,
        qaoa_ms=result["qaoa_ms"],
    )
