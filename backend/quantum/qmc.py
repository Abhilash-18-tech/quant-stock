"""Quantum Monte Carlo VaR estimation using Qiskit Aer statevector simulator.

For MVP we use amplitude encoding of the empirical loss distribution and a
simple amplitude estimation approach based on measuring the probability that
the portfolio loss exceeds a threshold.
"""
import time
from typing import Dict

import numpy as np
from qiskit import QuantumCircuit
from qiskit_aer import AerSimulator

from .encoding import loss_distribution_circuit


def _estimate_tail_probability(
    amplitudes: np.ndarray,
    threshold_bin: int,
) -> float:
    """Compute the probability that the portfolio loss falls in the tail.

    This is equivalent to summing |amplitude_i|^2 for all bins >= threshold_bin.
    In a real QAE implementation this would be done on quantum hardware; here we
    use the statevector directly for the MVP demo.
    """
    # The statevector is just the amplitude vector itself
    probs = amplitudes ** 2
    return float(probs[threshold_bin:].sum())


def compute_var_quantum(
    returns: np.ndarray,
    weights: np.ndarray,
    confidence: float = 0.95,
    n_qubits: int = 8,
) -> Dict[str, float]:
    """Estimate VaR/CVaR using quantum amplitude encoding + statevector simulation.

    Parameters
    ----------
    returns : np.ndarray
        Shape (T, N) — T days, N assets.
    weights : np.ndarray
        Shape (N,) — portfolio weights (must sum to ~1).
    confidence : float
        Confidence level for VaR (e.g. 0.95 for 95% VaR).
    n_qubits : int
        Number of qubits for loss distribution encoding. Supports 2**n_qubits bins.

    Returns
    -------
    dict
        {"var_95": float, "var_99": float, "cvar_95": float, "quantum_ms": int}
    """
    start_ms = time.time()

    # ── 1. Compute portfolio daily losses ──────────────────────────────────────
    portfolio_returns = returns @ weights  # shape (T,)
    losses = -portfolio_returns            # positive = loss

    # ── 2. Discretise loss distribution ───────────────────────────────────────
    n_bins = 2 ** n_qubits
    hist, bin_edges = np.histogram(losses, bins=n_bins)
    # Amplitude vector (unit norm)
    amplitudes = np.sqrt(hist / hist.sum()) if hist.sum() > 0 else np.ones(n_bins) / np.sqrt(n_bins)

    # ── 3. Build & run statevector circuit ────────────────────────────────────
    qc = QuantumCircuit(n_qubits)
    qc.initialize(amplitudes.tolist(), list(range(n_qubits)))
    qc.save_statevector()

    sim = AerSimulator(method="statevector")
    result = sim.run(qc, shots=1).result()
    sv = np.abs(result.get_statevector(qc).data)  # real amplitudes

    # ── 4. Derive VaR from the statevector probabilities ──────────────────────
    probs = sv ** 2  # probability per bin

    def quantile_from_probs(q: float) -> float:
        """Return the loss value at quantile q from the discretised distribution."""
        cumsum = np.cumsum(probs)
        bin_idx = int(np.searchsorted(cumsum, q))
        bin_idx = min(bin_idx, n_bins - 1)
        return float(bin_edges[bin_idx])

    var_95 = quantile_from_probs(confidence)
    var_99 = quantile_from_probs(0.99)

    # CVaR: expected loss above the 95% VaR threshold
    threshold_bin = int(np.searchsorted(bin_edges, var_95))
    tail_probs = probs[threshold_bin:]
    tail_losses = (bin_edges[threshold_bin: threshold_bin + len(tail_probs)] +
                   bin_edges[threshold_bin + 1: threshold_bin + 1 + len(tail_probs)]) / 2
    total_tail_prob = tail_probs.sum()
    cvar_95 = float(np.dot(tail_probs, tail_losses) / total_tail_prob) if total_tail_prob > 0 else float(var_95)

    quantum_ms = int((time.time() - start_ms) * 1000)

    return {
        "var_95": var_95,
        "var_99": var_99,
        "cvar_95": cvar_95,
        "quantum_ms": quantum_ms,
    }
