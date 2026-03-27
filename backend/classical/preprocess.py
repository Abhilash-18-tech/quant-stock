import numpy as np
import pandas as pd
from typing import Tuple

def generate_synthetic_returns(
    n_assets: int = 10,
    n_days: int = 504,
    seed: int = 42
) -> pd.DataFrame:
    """Generate correlated synthetic daily returns.
    Annualized vol 15-35%, correlation 0.2-0.7.
    Returns a DataFrame with columns as asset names (A0, A1, ...).
    """
    rng = np.random.default_rng(seed)
    # Random vol between 15% and 35% annual -> daily sigma
    daily_vol = np.sqrt(((rng.uniform(0.15, 0.35, n_assets) ** 2) / 252))
    # Random correlation matrix
    corr = rng.uniform(0.2, 0.7, size=(n_assets, n_assets))
    corr = (corr + corr.T) / 2
    np.fill_diagonal(corr, 1.0)
    # Covariance matrix
    cov = np.outer(daily_vol, daily_vol) * corr
    # Cholesky
    L = np.linalg.cholesky(cov)
    # Generate standard normal returns
    Z = rng.standard_normal((n_days, n_assets))
    returns = Z @ L.T
    cols = [f"A{i}" for i in range(n_assets)]
    return pd.DataFrame(returns, columns=cols)
