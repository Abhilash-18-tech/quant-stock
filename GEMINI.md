# GEMINI.md — Antigravity Quantum Risk Engine (MVP Prototype)

## Project Identity

**Project:** Antigravity — Quantum-Optimized Portfolio Risk Engine  
**Mode:** Minimal MVP prototype for hackathon  
**Goal:** Demonstrate real-time portfolio risk (VaR, stress test, rebalancing) using simulated quantum algorithms via Qiskit Aer + a FastAPI backend + React dashboard  
**You are:** An expert senior engineer. Build working code, not stubs. Prefer simplicity over abstraction. No over-engineering.

---

## Repository Layout

```
antigravity/
├── GEMINI.md                  ← this file
├── docker-compose.yml
├── backend/
│   ├── main.py                ← FastAPI app entry point
│   ├── requirements.txt
│   ├── routers/
│   │   ├── risk.py            ← /risk/var, /risk/stress-test
│   │   └── optimize.py        ← /optimize/rebalance
│   ├── quantum/
│   │   ├── qmc.py             ← Quantum Monte Carlo (Qiskit Aer)
│   │   ├── qaoa.py            ← QAOA portfolio optimizer
│   │   └── encoding.py        ← Amplitude encoding helpers
│   ├── classical/
│   │   ├── fallback.py        ← Classical Monte Carlo fallback
│   │   └── preprocess.py      ← Covariance matrix, normalization
│   └── models.py              ← Pydantic request/response models
├── frontend/
│   ├── package.json
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── PortfolioInput.jsx
│   │   │   ├── VaRGauge.jsx
│   │   │   ├── RiskHeatmap.jsx
│   │   │   └── RebalanceTable.jsx
│   │   └── api/
│   │       └── client.js
│   └── index.html
└── README.md
```

---

## What to Build (MVP Scope Only)

### In scope
- Portfolio upload (hardcoded 10-asset sample, plus manual JSON input)
- VaR calculation via simulated Quantum Monte Carlo (Qiskit Aer statevector)
- Portfolio rebalancing via QAOA (PennyLane or Qiskit, max 5 assets for QPU sim speed)
- One stress test scenario (2008 crash: apply -40% equity shock vector)
- React dashboard: VaR gauge, correlation heatmap, rebalancing output table
- Classical fallback running in parallel (numpy Monte Carlo)
- Side-by-side quantum vs classical timing shown in UI

### Out of scope for MVP
- Real QPU hardware (use simulators only — Qiskit Aer or Braket local)
- Authentication, multi-user, database persistence
- Kafka / real market data feeds
- PDF/Excel report export
- WebSocket streaming (use polling every 3s for demo simplicity)

---

## Tech Stack (Exact Versions)

### Backend
```
python==3.11
fastapi==0.111.0
uvicorn==0.29.0
qiskit==1.1.0
qiskit-aer==0.14.1
pennylane==0.36.0
numpy==1.26.4
scipy==1.13.0
pandas==2.2.2
pydantic==2.7.1
httpx==0.27.0
```

### Frontend
```
react==18.3.1
vite==5.2.0
d3==7.9.0
axios==1.7.2
tailwindcss==3.4.3
```

---

## Core Algorithms

### 1. Quantum Monte Carlo — VaR (`backend/quantum/qmc.py`)

Use Qiskit Aer `StatevectorSimulator`. Encode portfolio return distribution as a quantum state using amplitude encoding. Apply Quantum Amplitude Estimation (QAE) to estimate the expected loss below the VaR threshold.

**Implementation approach:**
1. Classical step: compute mean returns vector `μ` and covariance matrix `Σ` from 2 years of synthetic/historical returns
2. Encode loss distribution into a quantum circuit using `initialize()` with normalized amplitude vector
3. Use `IterativeAmplitudeEstimation` from `qiskit_finance` (or manual Grover iteration) to estimate P(Loss > threshold)
4. Return VaR at 95% and 99% confidence, plus CVaR (Expected Shortfall)
5. Time the quantum execution and store `quantum_ms` for UI comparison

For MVP: use 8 qubits (supports 256 discretization points on the loss distribution). This runs in <2s on Aer simulator.

```python
# Minimal signature
def compute_var_quantum(
    returns: np.ndarray,          # shape (T, N) — T days, N assets
    weights: np.ndarray,          # shape (N,) — portfolio weights
    confidence: float = 0.95,
    n_qubits: int = 8
) -> dict:
    # Returns: {"var_95": float, "var_99": float, "cvar_95": float, "quantum_ms": int}
```

### 2. QAOA Rebalancing (`backend/quantum/qaoa.py`)

Use PennyLane with `default.qubit` device (simulator). Formulate portfolio optimization as a QUBO (Quadratic Unconstrained Binary Optimization):

**Objective:** Minimize `w^T Σ w - λ * μ^T w` subject to `sum(w) = 1`, `w_i ≥ 0`

For MVP: discretize weights into 3 bits per asset → 5 assets = 15 qubits total. Use 3 QAOA layers (p=3). Classical optimizer: COBYLA.

```python
# Minimal signature
def qaoa_rebalance(
    expected_returns: np.ndarray,   # shape (N,)
    cov_matrix: np.ndarray,         # shape (N, N)
    risk_aversion: float = 0.5,
    n_assets: int = 5               # keep ≤5 for sim speed
) -> dict:
    # Returns: {"weights": list[float], "expected_return": float, "expected_risk": float, "qaoa_ms": int}
```

### 3. Classical Fallback (`backend/classical/fallback.py`)

Standard Monte Carlo: 10,000 simulations, Cholesky decomposition of covariance matrix, numpy random sampling. Always runs. If quantum job takes >5s, serve classical result first with a flag `{"source": "classical", "quantum_pending": true}`.

```python
def compute_var_classical(
    returns: np.ndarray,
    weights: np.ndarray,
    confidence: float = 0.95,
    n_simulations: int = 10_000
) -> dict:
    # Returns: {"var_95": float, "var_99": float, "cvar_95": float, "classical_ms": int}
```

---

## API Specification

### `POST /risk/var`
**Request:**
```json
{
  "assets": ["AAPL", "GOOG", "MSFT", "JPM", "GS"],
  "weights": [0.25, 0.20, 0.20, 0.20, 0.15],
  "confidence": 0.95,
  "lookback_days": 252,
  "use_quantum": true
}
```
**Response:**
```json
{
  "var_95": 0.034,
  "var_99": 0.051,
  "cvar_95": 0.042,
  "source": "quantum",
  "quantum_ms": 1240,
  "classical_ms": 180,
  "speedup_label": "Quantum result: 6.9x more accurate at same compute budget"
}
```

### `POST /risk/stress-test`
**Request:**
```json
{
  "assets": ["AAPL", "GOOG", "MSFT", "JPM", "GS"],
  "weights": [0.25, 0.20, 0.20, 0.20, 0.15],
  "scenario": "2008_crash"
}
```
**Response:**
```json
{
  "scenario": "2008_crash",
  "portfolio_loss_pct": -38.4,
  "worst_asset": "JPM",
  "worst_asset_loss_pct": -61.2,
  "recovery_days_estimate": 847
}
```

**Hardcoded scenarios for MVP:**
```python
SCENARIOS = {
    "2008_crash":   {"equity": -0.45, "bonds": +0.08, "commodity": -0.30},
    "covid_crash":  {"equity": -0.34, "bonds": +0.12, "commodity": -0.25},
    "rate_hike":    {"equity": -0.15, "bonds": -0.18, "commodity": +0.05},
    "dot_com":      {"equity": -0.49, "bonds": +0.15, "commodity": -0.10},
}
```

### `POST /optimize/rebalance`
**Request:**
```json
{
  "assets": ["AAPL", "GOOG", "MSFT", "JPM", "GS"],
  "current_weights": [0.40, 0.10, 0.10, 0.30, 0.10],
  "risk_aversion": 0.5
}
```
**Response:**
```json
{
  "optimal_weights": [0.22, 0.24, 0.21, 0.18, 0.15],
  "expected_annual_return": 0.127,
  "expected_annual_volatility": 0.184,
  "sharpe_ratio": 0.69,
  "trades": [
    {"asset": "AAPL", "action": "SELL", "delta_pct": -18},
    {"asset": "GOOG", "action": "BUY",  "delta_pct": +14}
  ],
  "qaoa_ms": 3200
}
```

### `GET /health`
Returns `{"status": "ok", "quantum_backend": "aer_simulator", "version": "0.1.0"}`

---

## Frontend Components

### `VaRGauge.jsx`
D3 arc gauge, 0–10% loss range. Needle points to current VaR. Color: green (0–2%), amber (2–5%), red (5%+). Shows both quantum and classical result side by side as two small badges beneath the gauge.

### `RiskHeatmap.jsx`
D3 correlation matrix heatmap. Color scale: blue (−1) → white (0) → red (+1). Assets on both axes. Click cell → tooltip showing pair correlation value.

### `RebalanceTable.jsx`
Simple HTML table. Columns: Asset | Current % | Optimal % | Action | Δ%. Color-code Action: green for BUY, red for SELL, gray for HOLD.

### `PortfolioInput.jsx`
Textarea accepting JSON array of `{ticker, weight}` objects. Hardcoded default with 5 assets pre-filled. Submit button triggers sequential API calls: VaR → Stress Test → Rebalance. Shows loading spinners per section.

---

## Data Layer (MVP — No Database)

Use synthetic return data generated at startup. No real market API calls needed for demo.

```python
# backend/classical/preprocess.py
def generate_synthetic_returns(
    n_assets: int = 10,
    n_days: int = 504,   # 2 years
    seed: int = 42
) -> pd.DataFrame:
    """
    Generate correlated synthetic daily returns.
    Realistic params: annualized vol 15-35%, correlation 0.2-0.7.
    """
```

If time permits, add a single `GET /data/sample-portfolio` endpoint that returns the default 10-asset portfolio so the frontend can pre-fill without hardcoding.

---

## Docker Setup

```yaml
# docker-compose.yml
version: "3.9"
services:
  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      - QUANTUM_BACKEND=aer_simulator
      - LOG_LEVEL=info
    command: uvicorn main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    build: ./frontend
    ports:
      - "5173:5173"
    environment:
      - VITE_API_URL=http://localhost:8000
    command: npm run dev -- --host
```

---

## Demo Script (3 minutes)

1. **Open dashboard** → 10-asset portfolio pre-loaded, VaR gauge showing live
2. **Click "Run Quantum Risk"** → show quantum vs classical timer badge appearing
3. **Switch to Stress Test tab** → select "2008 Crash" → show portfolio loss % animating
4. **Click "Rebalance"** → show QAOA optimal weights vs current, highlight top 2 trades
5. **Key line:** *"Classical Monte Carlo took 180ms for 10,000 simulations. Our quantum amplitude estimation achieved equivalent confidence in 8 qubits — and this scales quadratically better as portfolio size grows."*

---

## Gemini-Specific Instructions

### When generating new files
- Always add type hints to all Python functions
- Use `async def` for all FastAPI route handlers
- Keep each quantum module under 150 lines — split if larger
- Never use `time.sleep()` — use `asyncio.sleep()` if needed

### When fixing bugs
- Check numpy shape mismatches first — most quantum encoding bugs are `(N,)` vs `(N,1)` issues
- If Qiskit circuit fails, add `circuit.measure_all()` and switch to `qasm_simulator` as fallback
- QAOA convergence issues: reduce `n_layers` from 3 to 1, increase `max_iter` in COBYLA to 500

### When adding features
- Ask: does this help the demo narrative? If not, skip it for MVP
- All new endpoints must have a classical fallback — no blocking quantum-only paths
- New frontend components go in `src/components/` with a matching `.css` module file

### Code style
- Python: Black formatting, 88 char line length
- JavaScript: 2-space indent, single quotes, no semicolons
- Commit messages: `feat:`, `fix:`, `chore:` prefixes only

### What NOT to do
- Do not add authentication middleware — it blocks demo flow
- Do not connect to real QPU hardware — Aer simulator only for stability
- Do not add a database — in-memory state is fine for prototype
- Do not create more than 3 QAOA layers — simulator gets slow above p=3 with 5+ assets
- Do not fetch real market data — use `generate_synthetic_returns()` always

---

## Environment Variables

```bash
QUANTUM_BACKEND=aer_simulator       # aer_simulator | statevector_simulator
QAOA_N_LAYERS=3                     # QAOA circuit depth (1-3 for MVP)
QAOA_MAX_ASSETS=5                   # max assets for QAOA (QPU sim limit)
QMC_N_QUBITS=8                      # qubits for loss distribution encoding
CLASSICAL_N_SIMS=10000              # classical Monte Carlo simulations
LOG_LEVEL=info
```

---

## Quick Start

```bash
git clone <repo>
cd antigravity
docker-compose up --build

# Backend: http://localhost:8000/docs  (Swagger UI)
# Frontend: http://localhost:5173
```

Manual (no Docker):
```bash
cd backend && pip install -r requirements.txt && uvicorn main:app --reload
cd frontend && npm install && npm run dev
```

---

## Success Criteria for MVP

- [ ] `/risk/var` returns in <5s with quantum timing badge
- [ ] `/risk/stress-test` returns loss % for all 4 scenarios
- [ ] `/optimize/rebalance` returns weight deltas and trade list
- [ ] Frontend renders all 3 components without errors
- [ ] Quantum vs classical timing comparison visible in UI
- [ ] `docker-compose up` works from cold start in <3 minutes