"""QAOA-based portfolio rebalancing using PennyLane.

Formulates portfolio optimisation as a QUBO and solves it with QAOA on
the ``default.qubit`` simulator. Each asset weight is discretised into
3 bits, giving 8 possible weight levels per asset.
Max 5 assets (15 qubits) for simulator speed.
"""
import time
from typing import Dict, List

import numpy as np
import pennylane as qml
from scipy.optimize import minimize


# ── Helpers ────────────────────────────────────────────────────────────────────

N_WEIGHT_BITS = 3          # bits per asset → 8 levels (0 … 7)
N_WEIGHT_LEVELS = 2 ** N_WEIGHT_BITS  # 8


def _bits_to_weight(bits: np.ndarray, n_assets: int) -> np.ndarray:
    """Convert a binary bit-string of length n_assets*N_WEIGHT_BITS to weights.

    Each group of N_WEIGHT_BITS bits encodes an integer 0–7; we normalise so
    the weights sum to 1.
    """
    weights = np.zeros(n_assets)
    for i in range(n_assets):
        b = bits[i * N_WEIGHT_BITS: (i + 1) * N_WEIGHT_BITS]
        val = int(np.dot(b, 2 ** np.arange(N_WEIGHT_BITS - 1, -1, -1)))
        weights[i] = val
    total = weights.sum()
    if total == 0:
        return np.ones(n_assets) / n_assets
    return weights / total


def _qubo_cost(weights: np.ndarray, mu: np.ndarray, sigma: np.ndarray, lam: float) -> float:
    """QUBO objective: minimise portfolio risk minus risk-adjusted return."""
    risk = weights @ sigma @ weights
    ret = mu @ weights
    return float(risk - lam * ret)


# ── QAOA circuit ───────────────────────────────────────────────────────────────

def _build_qaoa(n_qubits: int, n_layers: int, mu: np.ndarray, sigma: np.ndarray, lam: float):
    """Return a PennyLane QNode that runs the QAOA circuit and returns the cost."""
    dev = qml.device("default.qubit", wires=n_qubits)
    n_assets = len(mu)

    def cost_fn(z_bits: np.ndarray) -> float:
        """Classical cost from a bitstring."""
        w = _bits_to_weight(z_bits, n_assets)
        return _qubo_cost(w, mu, sigma, lam)

    @qml.qnode(dev)
    def circuit(gammas, betas):
        # Initial superposition
        for i in range(n_qubits):
            qml.Hadamard(wires=i)
        for layer in range(n_layers):
            # Problem unitary: phase separation along computational basis
            # We apply ZZ interactions proportional to sigma (coupling)
            for i in range(n_assets):
                for j in range(i + 1, n_assets):
                    coeff = sigma[i, j] * gammas[layer]
                    for bi in range(N_WEIGHT_BITS):
                        for bj in range(N_WEIGHT_BITS):
                            qi = i * N_WEIGHT_BITS + bi
                            qj = j * N_WEIGHT_BITS + bj
                            qml.IsingZZ(2 * coeff, wires=[qi, qj])
            # Mixer unitary: X rotations
            for i in range(n_qubits):
                qml.RX(2 * betas[layer], wires=i)
        return qml.probs(wires=range(n_qubits))

    return circuit, cost_fn


def qaoa_rebalance(
    expected_returns: np.ndarray,
    cov_matrix: np.ndarray,
    risk_aversion: float = 0.5,
    n_assets: int = 5,
    n_layers: int = 3,
) -> Dict:
    """Run QAOA to find optimal portfolio weights.

    Parameters
    ----------
    expected_returns : np.ndarray  shape (N,)
    cov_matrix       : np.ndarray  shape (N, N)
    risk_aversion    : float       λ in objective (higher = more return-seeking)
    n_assets         : int         ≤5 for simulator speed
    n_layers         : int         QAOA depth p (1-3)

    Returns
    -------
    dict with keys: weights, expected_return, expected_risk, qaoa_ms
    """
    start = time.time()

    mu = expected_returns[:n_assets]
    sigma = cov_matrix[:n_assets, :n_assets]
    n_qubits = n_assets * N_WEIGHT_BITS

    circuit, cost_fn = _build_qaoa(n_qubits, n_layers, mu, sigma, risk_aversion)

    # ── Optimise QAOA parameters ───────────────────────────────────────────────
    rng = np.random.default_rng(42)
    gammas_init = rng.uniform(0, np.pi, n_layers)
    betas_init = rng.uniform(0, np.pi / 2, n_layers)
    params_init = np.concatenate([gammas_init, betas_init])

    def qaoa_energy(params: np.ndarray) -> float:
        gammas = params[:n_layers]
        betas = params[n_layers:]
        probs = circuit(gammas, betas)
        # Expected cost = sum_z P(z) * cost(z)
        energy = 0.0
        for idx, p in enumerate(probs):
            bits = np.array(list(map(int, format(idx, f"0{n_qubits}b"))), dtype=float)
            w = _bits_to_weight(bits, n_assets)
            energy += p * _qubo_cost(w, mu, sigma, risk_aversion)
        return float(energy)

    opt_result = minimize(
        qaoa_energy,
        params_init,
        method="COBYLA",
        options={"maxiter": 500, "rhobeg": 0.5},
    )

    # ── Extract optimal weights from the optimised circuit ─────────────────────
    gammas_opt = opt_result.x[:n_layers]
    betas_opt = opt_result.x[n_layers:]
    probs = circuit(gammas_opt, betas_opt)

    best_idx = int(np.argmax(probs))
    bits = np.array(list(map(int, format(best_idx, f"0{n_qubits}b"))), dtype=float)
    optimal_weights = _bits_to_weight(bits, n_assets)

    # ── Portfolio metrics ──────────────────────────────────────────────────────
    ann_return = float((mu @ optimal_weights) * 252)
    ann_vol = float(np.sqrt(optimal_weights @ sigma @ optimal_weights) * np.sqrt(252))
    sharpe = ann_return / ann_vol if ann_vol > 0 else 0.0

    qaoa_ms = int((time.time() - start) * 1000)

    return {
        "weights": optimal_weights.tolist(),
        "expected_return": ann_return,
        "expected_risk": ann_vol,
        "sharpe_ratio": sharpe,
        "qaoa_ms": qaoa_ms,
    }
