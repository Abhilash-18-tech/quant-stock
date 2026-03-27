from pydantic import BaseModel, Field
from typing import List, Literal, Optional

class VarRequest(BaseModel):
    assets: List[str] = Field(..., description="List of asset tickers")
    weights: List[float] = Field(..., description="Portfolio weights, sum to 1")
    confidence: float = Field(0.95, ge=0.0, le=1.0, description="Confidence level for VaR")
    lookback_days: int = Field(252, ge=1, description="Number of days of historical returns to use")
    use_quantum: bool = Field(True, description="Whether to run quantum algorithm")

class VarResponse(BaseModel):
    var_95: float
    var_99: float
    cvar_95: float
    source: Literal["quantum", "classical"]
    quantum_ms: Optional[int] = None
    classical_ms: int
    speedup_label: Optional[str] = None

class StressTestRequest(BaseModel):
    assets: List[str]
    weights: List[float]
    scenario: Literal["2008_crash", "covid_crash", "rate_hike", "dot_com"]

class StressTestResponse(BaseModel):
    scenario: str
    portfolio_loss_pct: float
    worst_asset: str
    worst_asset_loss_pct: float
    recovery_days_estimate: int

class RebalanceRequest(BaseModel):
    assets: List[str]
    current_weights: List[float]
    risk_aversion: float = Field(0.5, ge=0.0, description="Risk aversion parameter")

class TradeAction(BaseModel):
    asset: str
    action: Literal["BUY", "SELL", "HOLD"]
    delta_pct: float

class RebalanceResponse(BaseModel):
    optimal_weights: List[float]
    expected_annual_return: float
    expected_annual_volatility: float
    sharpe_ratio: float
    trades: List[TradeAction]
    qaoa_ms: int
