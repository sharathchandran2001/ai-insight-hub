"""Pure-NumPy statevector simulation for the quantum concept modules.

Everything here is an honest simulation of the linear algebra a real quantum
computer performs. It is *not* a quantum computer: the cost of storing the
statevector doubles with every qubit, which is exactly why real quantum
hardware matters and why these demos stay small.
"""
from __future__ import annotations

import math
from fractions import Fraction

import numpy as np

RNG = np.random.default_rng()


# --------------------------------------------------------------------------
# 1. Superposition  -- a single qubit
# --------------------------------------------------------------------------
def superposition(theta: float, phi: float, shots: int) -> dict:
    """State  |psi> = cos(theta/2)|0> + e^{i.phi} sin(theta/2)|1>.

    theta = 0      -> |0>            (certain)
    theta = pi/2   -> equal weight   (a Hadamard-like state)
    theta = pi     -> |1>            (certain)
    """
    a = math.cos(theta / 2.0)
    b = math.sin(theta / 2.0) * np.exp(1j * phi)
    psi = np.array([a, b], dtype=complex)

    probs = np.abs(psi) ** 2
    probs = probs / probs.sum()

    draws = RNG.choice(2, size=shots, p=probs)
    counts = {"0": int((draws == 0).sum()), "1": int((draws == 1).sum())}

    # Bloch vector
    bloch = {
        "x": float(math.sin(theta) * math.cos(phi)),
        "y": float(math.sin(theta) * math.sin(phi)),
        "z": float(math.cos(theta)),
    }

    return {
        "statevector": [
            {"basis": "0", "re": float(psi[0].real), "im": float(psi[0].imag)},
            {"basis": "1", "re": float(psi[1].real), "im": float(psi[1].imag)},
        ],
        "probabilities": {"0": float(probs[0]), "1": float(probs[1])},
        "counts": counts,
        "shots": shots,
        "bloch": bloch,
        "note": (
            "Amplitudes can be negative or complex; probabilities cannot. "
            "That is what makes interference possible and is the real content "
            "of superposition -- not 'both values at once'."
        ),
    }


def interference(theta: float, phi: float, shots: int) -> dict:
    """Apply a second Hadamard after the rotation, to show interference.

    With phi = 0 and theta = pi/2 the two paths recombine and the outcome
    becomes certain again. Classical coin flips never do this.
    """
    h = np.array([[1, 1], [1, -1]], dtype=complex) / math.sqrt(2.0)
    a = math.cos(theta / 2.0)
    b = math.sin(theta / 2.0) * np.exp(1j * phi)
    psi = h @ np.array([a, b], dtype=complex)

    probs = np.abs(psi) ** 2
    probs = probs / probs.sum()
    draws = RNG.choice(2, size=shots, p=probs)

    return {
        "probabilities": {"0": float(probs[0]), "1": float(probs[1])},
        "counts": {"0": int((draws == 0).sum()), "1": int((draws == 1).sum())},
        "shots": shots,
        "note": (
            "A fair classical coin flipped twice is still fair. A qubit put "
            "through two Hadamards returns to a certain outcome, because the "
            "amplitudes cancel. Interference is the difference."
        ),
    }


# --------------------------------------------------------------------------
# 2. Entanglement -- Bell pairs and the CHSH inequality
# --------------------------------------------------------------------------
BELL_STATES = {
    "phi_plus": np.array([1, 0, 0, 1], dtype=complex) / math.sqrt(2.0),
    "phi_minus": np.array([1, 0, 0, -1], dtype=complex) / math.sqrt(2.0),
    "psi_plus": np.array([0, 1, 1, 0], dtype=complex) / math.sqrt(2.0),
    "psi_minus": np.array([0, 1, -1, 0], dtype=complex) / math.sqrt(2.0),
}


def _ry(angle: float) -> np.ndarray:
    c, s = math.cos(angle / 2.0), math.sin(angle / 2.0)
    return np.array([[c, -s], [s, c]], dtype=complex)


def _measure_two_qubit(psi: np.ndarray, angle_a: float, angle_b: float,
                       shots: int) -> np.ndarray:
    """Rotate each qubit into its measurement basis, then sample in Z."""
    u = np.kron(_ry(-angle_a), _ry(-angle_b))
    out = u @ psi
    probs = np.abs(out) ** 2
    probs = probs / probs.sum()
    return RNG.choice(4, size=shots, p=probs)


def bell_pair(state: str, angle_a: float, angle_b: float, shots: int) -> dict:
    psi = BELL_STATES[state]
    draws = _measure_two_qubit(psi, angle_a, angle_b, shots)

    labels = ["00", "01", "10", "11"]
    counts = {lab: int((draws == i).sum()) for i, lab in enumerate(labels)}
    agree = counts["00"] + counts["11"]

    # Correlation E = P(same) - P(different)
    corr = (agree - (shots - agree)) / shots

    return {
        "state": state,
        "counts": counts,
        "shots": shots,
        "agreement_rate": agree / shots,
        "correlation": float(corr),
        "note": (
            "Each qubit on its own looks like a fair coin. The correlation "
            "between them is what carries the information, and it is stronger "
            "than any shared-list-of-answers strategy can produce."
        ),
    }


def chsh(shots: int) -> dict:
    """Bell test. Classical hidden variables cap |S| at 2; quantum reaches 2*sqrt(2)."""
    psi = BELL_STATES["phi_plus"]

    a, a2 = 0.0, math.pi / 2.0
    b, b2 = math.pi / 4.0, -math.pi / 4.0
    settings = [("a_b", a, b), ("a_b2", a, b2), ("a2_b", a2, b), ("a2_b2", a2, b2)]

    corr = {}
    detail = []
    for name, ang_a, ang_b in settings:
        draws = _measure_two_qubit(psi, ang_a, ang_b, shots)
        agree = int(((draws == 0) | (draws == 3)).sum())
        e = (agree - (shots - agree)) / shots
        corr[name] = float(e)
        detail.append({
            "setting": name,
            "angle_a_deg": round(math.degrees(ang_a), 1),
            "angle_b_deg": round(math.degrees(ang_b), 1),
            "correlation": float(e),
            "theory": float(math.cos(ang_a - ang_b)),
        })

    s = corr["a_b"] + corr["a_b2"] + corr["a2_b"] - corr["a2_b2"]

    return {
        "S": float(s),
        "classical_bound": 2.0,
        "quantum_bound": float(2 * math.sqrt(2)),
        "violates_classical_bound": bool(abs(s) > 2.0),
        "settings": detail,
        "shots_per_setting": shots,
        "note": (
            "If the two particles carried pre-agreed answers, |S| could never "
            "exceed 2. Measured values near 2.83 rule that out. This is the "
            "experiment that makes entanglement-based key exchange (E91) work."
        ),
    }


# --------------------------------------------------------------------------
# 3. Grover's algorithm -- quadratic speedup for unstructured search
# --------------------------------------------------------------------------
def grover(n_qubits: int, marked: int, iterations: int | None = None) -> dict:
    n = 2 ** n_qubits
    if not 0 <= marked < n:
        raise ValueError(f"marked must be in [0, {n})")

    optimal = int(round(math.pi / 4.0 * math.sqrt(n)))
    steps = optimal if iterations is None else iterations

    psi = np.full(n, 1.0 / math.sqrt(n), dtype=complex)
    history = [{"iteration": 0, "p_marked": float(abs(psi[marked]) ** 2)}]

    for k in range(1, steps + 1):
        psi[marked] *= -1                      # oracle
        mean = psi.mean()
        psi = 2 * mean - psi                   # diffusion
        history.append({"iteration": k, "p_marked": float(abs(psi[marked]) ** 2)})

    probs = np.abs(psi) ** 2
    probs = probs / probs.sum()

    return {
        "n_items": n,
        "n_qubits": n_qubits,
        "marked": marked,
        "iterations_run": steps,
        "optimal_iterations": optimal,
        "classical_average_queries": n / 2.0,
        "quantum_queries": steps,
        "final_probability": float(probs[marked]),
        "history": history,
        "distribution": [float(p) for p in probs],
        "note": (
            "Grover is a square-root speedup, not an exponential one. For "
            "symmetric crypto that means an n-bit key behaves like n/2 bits, "
            "so AES-128 drops to roughly 64-bit strength and AES-256 stays "
            "comfortable. The fix is simply longer keys."
        ),
    }


# --------------------------------------------------------------------------
# 4. Shor's algorithm -- period finding (the part that breaks RSA)
# --------------------------------------------------------------------------
def _qft_matrix(dim: int) -> np.ndarray:
    j = np.arange(dim)
    return np.exp(2j * math.pi * np.outer(j, j) / dim) / math.sqrt(dim)


def shor(n_value: int, a: int, n_count: int = 8, shots: int = 512) -> dict:
    if n_value < 3 or n_value % 2 == 0:
        raise ValueError("N must be an odd integer >= 3")
    if math.gcd(a, n_value) != 1:
        return {
            "N": n_value, "a": a,
            "lucky_factor": math.gcd(a, n_value),
            "note": "gcd(a, N) > 1, so a classical gcd already factors N. Pick another a.",
        }

    n_work = max(1, math.ceil(math.log2(n_value)))
    dim_c, dim_w = 2 ** n_count, 2 ** n_work
    if dim_c * dim_w > 2 ** 22:
        raise ValueError("State too large for this demo. Reduce N or n_count.")

    # |x> |a^x mod N>, uniform over x
    psi = np.zeros((dim_c, dim_w), dtype=complex)
    for x in range(dim_c):
        psi[x, pow(a, x, n_value)] = 1.0
    psi /= np.linalg.norm(psi)

    # QFT over the counting register
    psi = _qft_matrix(dim_c) @ psi

    probs_c = (np.abs(psi) ** 2).sum(axis=1)
    probs_c = probs_c / probs_c.sum()

    draws = RNG.choice(dim_c, size=shots, p=probs_c)

    # Continued fractions: measured/dim_c ~= k/r
    period_votes: dict[int, int] = {}
    for m in draws:
        if m == 0:
            continue
        frac = Fraction(int(m), dim_c).limit_denominator(n_value)
        r = frac.denominator
        if r > 0 and pow(a, r, n_value) == 1:
            period_votes[r] = period_votes.get(r, 0) + 1

    period = min(period_votes, key=lambda r: (-period_votes[r], r)) if period_votes else None

    factors = None
    if period and period % 2 == 0:
        y = pow(a, period // 2, n_value)
        if y != n_value - 1:
            f1, f2 = math.gcd(y - 1, n_value), math.gcd(y + 1, n_value)
            cand = sorted({f for f in (f1, f2) if 1 < f < n_value})
            if len(cand) >= 1:
                other = n_value // cand[0]
                factors = sorted({cand[0], other})

    peaks = np.argsort(probs_c)[::-1][:8]
    spectrum = [{"measured": int(p), "probability": float(probs_c[p])} for p in peaks]

    return {
        "N": n_value,
        "a": a,
        "counting_qubits": n_count,
        "work_qubits": n_work,
        "total_qubits": n_count + n_work,
        "period": period,
        "factors": factors,
        "shots": shots,
        "top_peaks": spectrum,
        "distribution": [float(p) for p in probs_c],
        "reality_check": (
            f"This simulates {n_count + n_work} qubits to factor {n_value}. "
            "A 2048-bit RSA key needs on the order of 20 million noisy physical "
            "qubits running for hours. Nothing close to that exists. A working "
            "demo on N=15 says nothing about RSA being broken today -- the "
            "threat is to data recorded now and decrypted decades later."
        ),
    }
