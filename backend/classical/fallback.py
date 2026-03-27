import numpy as np, time
from typing import Dict

def compute_var_classical(
    returns: np.ndarray,
    weights: np.ndarray,
    confidence: float = 0.95,
    n_simulations: int = 10000,
) -> Dict[str, float]:
    """Standard Monte‑Carlo VaR estimation.
    Returns a dict with var_95, var_99, cvar_95.
    """
    # Compute portfolio daily returns
    portfolio_returns = returns @ weights
    # Simulate future returns by bootstrapping
    rng = np.random.default_rng()
    sims = rng.choice(portfolio_returns, size=n_simulations)
    # Losses are negative returns
    losses = -sims
    var_95 = np.percentile(losses, 95)
    var_99 = np.percentile(losses, 99)
    # Conditional VaR (expected shortfall) at 95%
    cvar_95 = losses[losses >= var_95].mean()
    return {"var_95": float(var_95), "var_99": float(var_99), "cvar_95": float(cvar_95)}
