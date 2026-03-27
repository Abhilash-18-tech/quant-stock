"""Amplitude encoding helpers for Qiskit circuits."""
import numpy as np
from qiskit import QuantumCircuit


def normalize_to_amplitudes(values: np.ndarray) -> np.ndarray:
    """Normalize a non-negative array to a unit-norm amplitude vector.

    Parameters
    ----------
    values : np.ndarray
        Non-negative values (e.g. histogram counts or probabilities).

    Returns
    -------
    np.ndarray
        Unit-norm amplitude vector suitable for ``QuantumCircuit.initialize()``.
    """
    values = np.array(values, dtype=float)
    # Clip negatives (should not occur, but safety)
    values = np.clip(values, 0, None)
    total = values.sum()
    if total == 0:
        n = len(values)
        return np.ones(n) / np.sqrt(n)
    probs = values / total
    return np.sqrt(probs)


def loss_distribution_circuit(
    losses: np.ndarray,
    n_qubits: int = 8,
) -> QuantumCircuit:
    """Build a quantum circuit that encodes the empirical loss distribution.

    Parameters
    ----------
    losses : np.ndarray
        1-D array of observed portfolio losses (positive = loss).
    n_qubits : int
        Number of qubits; 2**n_qubits discretisation bins.

    Returns
    -------
    QuantumCircuit
        Circuit with the loss distribution amplitude-encoded into its state.
    """
    bins = 2 ** n_qubits
    hist, _ = np.histogram(losses, bins=bins)
    amplitudes = normalize_to_amplitudes(hist)

    qc = QuantumCircuit(n_qubits)
    qc.initialize(amplitudes, range(n_qubits))
    return qc
