# Antigravity — Quantum-Optimized Portfolio Risk Engine

Minimal MVP prototype for demonstrating real-time portfolio risk (VaR, stress test, rebalancing) using simulated quantum algorithms via Qiskit Aer + a FastAPI backend + React dashboard.

## Quick Start (Docker)

To run the entire stack (FastAPI backend + Vite/React frontend) with Docker Compose:

```bash
docker-compose up --build
```

- **Backend API Docs (Swagger UI):** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Frontend Dashboard:** [http://localhost:5173](http://localhost:5173)

---

## Manual Setup (Without Docker)

If you prefer to run the services locally without Docker:

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv venv
# On Windows: venv\Scripts\activate
# On macOS/Linux: source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload
```
The backend will run on http://localhost:8000.

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```
The frontend will run on http://localhost:5173.

---

## Features

- **VaR Calculation:** Value at Risk computed via Quantum Amplitude Estimation vs Classical Monte Carlo.
- **Stress Testing:** See the impact of historical scenarios (2008 Crash, COVID, Rate Hikes) on the portfolio.
- **Optimization:** Portfolio rebalancing recommendations generated via QAOA (Quantum Approximate Optimization Algorithm).
- **Interactive Dashboard:** Beautiful glassmorphism UI with D3 charts and real-time updates.

## Tech Stack
- **Backend:** Python 3.11, FastAPI, Qiskit, Qiskit Aer, PennyLane, NumPy, SciPy, Pandas
- **Frontend:** React 18, Vite, Tailwind CSS, D3.js, Axios
