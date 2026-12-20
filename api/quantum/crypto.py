"""The security half: what quantum breaks, what quantum offers, what actually defends.

Group A -- what quantum breaks:    Shor, Grover          (see quantum.py)
Group B -- what quantum offers:    BB84, E91, QRNG       (here)
Group C -- what actually defends:  ML-KEM, ML-DSA, SLH-DSA (here, real crypto)

The point of the grouping: the working defence against quantum computers is
classical mathematics that quantum computers are not known to break. It is not
quantum technology.
"""
from __future__ import annotations

import math
import os
import time

import numpy as np

RNG = np.random.default_rng()

# Real post-quantum primitives, if the library is present.
try:
    from quantcrypt.kem import MLKEM_512, MLKEM_768, MLKEM_1024
    from quantcrypt.dss import MLDSA_44, MLDSA_65, MLDSA_87, FALCON_512, \
        FALCON_1024, FAST_SPHINCS, SMALL_SPHINCS
    PQC_AVAILABLE = True
except Exception:          # pragma: no cover - optional dependency
    PQC_AVAILABLE = False


# --------------------------------------------------------------------------
# BB84 -- key exchange that detects eavesdropping, via no-cloning
# --------------------------------------------------------------------------
def bb84(n_bits: int = 512, eve_rate: float = 0.0,
         sample_rows: int = 12) -> dict:
    """Alice sends qubits in random bases; Eve cannot copy them without guessing.

    Eve has no way to clone an unknown state, so to learn a bit she must
    measure -- and measuring in the wrong basis randomises it. That damage is
    what Alice and Bob see as errors.
    """
    alice_bits = RNG.integers(0, 2, n_bits)
    alice_bases = RNG.integers(0, 2, n_bits)

    bits_in_flight = alice_bits.copy()
    eve_bases = RNG.integers(0, 2, n_bits)
    eve_acts = RNG.random(n_bits) < eve_rate

    # Where Eve measures in the wrong basis, the bit is randomised.
    wrong_basis = eve_acts & (eve_bases != alice_bases)
    bits_in_flight[wrong_basis] = RNG.integers(0, 2, int(wrong_basis.sum()))
    eve_results = np.where(eve_acts, bits_in_flight, -1)

    bob_bases = RNG.integers(0, 2, n_bits)
    bob_bits = bits_in_flight.copy()
    bob_wrong = bob_bases != alice_bases
    bob_bits[bob_wrong] = RNG.integers(0, 2, int(bob_wrong.sum()))

    # Sifting: keep only positions where the bases happened to match
    keep = alice_bases == bob_bases
    sifted_a, sifted_b = alice_bits[keep], bob_bits[keep]
    n_sifted = int(keep.sum())

    # Sacrifice a quarter of the sifted key to estimate the error rate
    n_check = max(1, n_sifted // 4)
    errors = int((sifted_a[:n_check] != sifted_b[:n_check]).sum())
    qber = errors / n_check

    final_a, final_b = sifted_a[n_check:], sifted_b[n_check:]
    eve_known = int(((eve_results[keep][:n_check] != -1)).sum())

    rows = []
    for i in range(min(sample_rows, n_bits)):
        rows.append({
            "index": i,
            "alice_bit": int(alice_bits[i]),
            "alice_basis": "+" if alice_bases[i] == 0 else "x",
            "eve_measured": bool(eve_acts[i]),
            "bob_basis": "+" if bob_bases[i] == 0 else "x",
            "bob_bit": int(bob_bits[i]),
            "kept": bool(keep[i]),
            "mismatch": bool(keep[i] and alice_bits[i] != bob_bits[i]),
        })

    abort = qber > 0.11
    return {
        "n_sent": n_bits,
        "n_sifted": n_sifted,
        "n_checked": n_check,
        "errors_found": errors,
        "qber": float(qber),
        "final_key_bits": int(len(final_a)),
        "eve_rate": eve_rate,
        "eve_bits_touched": eve_known,
        "abort_threshold": 0.11,
        "aborted": bool(abort),
        "verdict": (
            "Channel compromised -- discard the key and try again."
            if abort else
            "Error rate within tolerance -- key accepted."
        ),
        "sample": rows,
        "note": (
            "Full interception drives the error rate to about 25%. There is no "
            "passive wiretap for this channel: learning the bits is what "
            "reveals the eavesdropper. That guarantee comes from physics, not "
            "from a hardness assumption -- but it needs special hardware and "
            "protects only the link, not the data at either end."
        ),
    }


# --------------------------------------------------------------------------
# E91 -- entanglement-based key exchange, secured by a Bell test
# --------------------------------------------------------------------------
def e91(n_pairs: int = 512, eve_rate: float = 0.0) -> dict:
    """Alice and Bob share Bell pairs. A CHSH test certifies no one intercepted.

    Eve is simulated honestly as intercept-and-resend: she measures each
    intercepted pair along a random direction, which collapses the entangled
    state into a product state. Alice and Bob then measure that collapsed
    state, and the Bell violation disappears.
    """
    from .quantum import BELL_STATES, _measure_two_qubit

    psi = BELL_STATES["phi_plus"]

    def correlation(ang_a: float, ang_b: float) -> float:
        n_eve = int(RNG.binomial(n_pairs, eve_rate))
        n_clean = n_pairs - n_eve
        agree = 0

        if n_clean:
            draws = _measure_two_qubit(psi, ang_a, ang_b, n_clean)
            agree += int(((draws == 0) | (draws == 3)).sum())

        if n_eve:
            # Eve measures along a random direction; the pair collapses to a
            # product of that direction's eigenstates, both with her outcome.
            theta_e = RNG.uniform(0.0, 2.0 * math.pi, n_eve)
            # Her outcome on Phi+ is unbiased; both qubits collapse together.
            s_eve = RNG.integers(0, 2, n_eve) * 2 - 1          # +1 or -1
            # P(Alice gets +1 | eigenstate s along theta_e)
            pa = np.where(s_eve == 1,
                          np.cos((ang_a - theta_e) / 2.0) ** 2,
                          np.sin((ang_a - theta_e) / 2.0) ** 2)
            pb = np.where(s_eve == 1,
                          np.cos((ang_b - theta_e) / 2.0) ** 2,
                          np.sin((ang_b - theta_e) / 2.0) ** 2)
            ra = (RNG.random(n_eve) < pa)
            rb = (RNG.random(n_eve) < pb)
            agree += int((ra == rb).sum())

        return float((agree - (n_pairs - agree)) / n_pairs)

    a, a2 = 0.0, math.pi / 2.0
    b, b2 = math.pi / 4.0, -math.pi / 4.0
    e_ab, e_ab2 = correlation(a, b), correlation(a, b2)
    e_a2b, e_a2b2 = correlation(a2, b), correlation(a2, b2)
    s = e_ab + e_ab2 + e_a2b - e_a2b2

    draws = _measure_two_qubit(psi, 0.0, 0.0, n_pairs)
    key_bits = int(((draws == 0) | (draws == 3)).sum())

    secure = abs(s) > 2.0
    return {
        "n_pairs": n_pairs,
        "eve_rate": eve_rate,
        "S": float(s),
        "correlations": {"a_b": e_ab, "a_b2": e_ab2,
                         "a2_b": e_a2b, "a2_b2": e_a2b2},
        "classical_bound": 2.0,
        "quantum_bound": float(2 * math.sqrt(2)),
        "secure": bool(secure),
        "key_bits_available": key_bits,
        "verdict": (
            "Bell inequality violated -- the pairs were genuinely entangled "
            "and nobody intercepted them."
            if secure else
            "No Bell violation -- the correlations are classical. Assume "
            "interception and discard."
        ),
        "note": (
            "E91 turns the Bell test into a security check. Eve is simulated "
            "as intercept-and-resend: measuring the pair collapses it into a "
            "product state, and the S value falls back under 2. You verify "
            "security by checking physics, not by trusting a vendor."
        ),
    }


# --------------------------------------------------------------------------
# QRNG -- randomness from measurement, compared with a software PRNG
# --------------------------------------------------------------------------
def qrng(n_bits: int = 4096) -> dict:
    """Measure |+> states. Each outcome is unpredictable in principle."""
    # Simulated quantum source: measuring |+> gives a genuine 50/50 outcome.
    q_bits = RNG.integers(0, 2, n_bits)
    # A deliberately poor PRNG, for contrast
    seed, lcg = 12345, []
    for _ in range(n_bits):
        seed = (1103515245 * seed + 12345) % (2 ** 31)
        lcg.append((seed >> 16) & 1)
    p_bits = np.array(lcg)

    def analyse(bits: np.ndarray) -> dict:
        ones = int(bits.sum())
        n = len(bits)
        runs = int(1 + (bits[1:] != bits[:-1]).sum())
        expected_runs = (2 * ones * (n - ones)) / n + 1
        pairs = bits[: (n // 2) * 2].reshape(-1, 2)
        codes = pairs[:, 0] * 2 + pairs[:, 1]
        hist = [int((codes == i).sum()) for i in range(4)]
        exp = len(codes) / 4
        chi2 = sum((h - exp) ** 2 / exp for h in hist) if exp else 0.0
        p = ones / n
        entropy = 0.0 if p in (0.0, 1.0) else -(p * math.log2(p) + (1 - p) * math.log2(1 - p))
        return {
            "ones": ones, "zeros": n - ones,
            "bias": float(ones / n - 0.5),
            "shannon_entropy_per_bit": float(entropy),
            "runs": runs,
            "expected_runs": float(expected_runs),
            "pair_histogram": hist,
            "chi_square": float(chi2),
            "chi_square_critical_95": 7.815,
        }

    return {
        "n_bits": n_bits,
        "quantum": analyse(q_bits),
        "weak_prng": analyse(p_bits),
        "quantum_sample": "".join(str(b) for b in q_bits[:64]),
        "prng_sample": "".join(str(b) for b in p_bits[:64]),
        "note": (
            "Statistical tests cannot prove randomness -- a good PRNG passes "
            "them all while being fully determined by its seed. The quantum "
            "claim is different in kind: the outcome is unpredictable in "
            "principle, not merely hard to predict. Note this demo simulates "
            "that source with a classical PRNG, so treat the left column as "
            "an illustration of what a real QRNG would produce."
        ),
    }


# --------------------------------------------------------------------------
# Group C -- the standards that actually defend, running for real
# --------------------------------------------------------------------------
KEM_ALGOS = {"ML-KEM-512": "MLKEM_512", "ML-KEM-768": "MLKEM_768",
             "ML-KEM-1024": "MLKEM_1024"}
DSS_ALGOS = {"ML-DSA-44": "MLDSA_44", "ML-DSA-65": "MLDSA_65",
             "ML-DSA-87": "MLDSA_87", "FN-DSA-512": "FALCON_512",
             "FN-DSA-1024": "FALCON_1024",
             "SLH-DSA-fast": "FAST_SPHINCS", "SLH-DSA-small": "SMALL_SPHINCS"}

STANDARD_INFO = {
    "ML-KEM": {"fips": "FIPS 203", "status": "published 13 Aug 2024",
               "family": "module lattice", "role": "key encapsulation"},
    "ML-DSA": {"fips": "FIPS 204", "status": "published 13 Aug 2024",
               "family": "module lattice", "role": "digital signature"},
    "SLH-DSA": {"fips": "FIPS 205", "status": "published 13 Aug 2024",
                "family": "hash-based", "role": "digital signature"},
    "FN-DSA": {"fips": "FIPS 206", "status": "in development",
               "family": "NTRU lattice", "role": "digital signature"},
}


def _info_for(name: str) -> dict:
    for prefix, info in STANDARD_INFO.items():
        if name.startswith(prefix):
            return info
    return {}


def pqc_kem(algorithm: str = "ML-KEM-768", message: str = "") -> dict:
    if not PQC_AVAILABLE:
        return {"available": False,
                "error": "quantcrypt is not installed. pip install quantcrypt"}
    import quantcrypt.kem as kem_mod
    cls = getattr(kem_mod, KEM_ALGOS[algorithm])
    k = cls()

    t0 = time.perf_counter(); pk, sk = k.keygen(); t_key = time.perf_counter() - t0
    t0 = time.perf_counter(); ct, ss_a = k.encaps(pk); t_enc = time.perf_counter() - t0
    t0 = time.perf_counter(); ss_b = k.decaps(sk, ct); t_dec = time.perf_counter() - t0

    return {
        "available": True, "algorithm": algorithm, "real_cryptography": True,
        **_info_for(algorithm),
        "public_key_bytes": len(pk), "secret_key_bytes": len(sk),
        "ciphertext_bytes": len(ct), "shared_secret_bytes": len(ss_a),
        "shared_secret_match": ss_a == ss_b,
        "shared_secret_preview": ss_a[:16].hex(),
        "public_key_preview": pk[:32].hex(),
        "ciphertext_preview": ct[:32].hex(),
        "timings_ms": {"keygen": round(t_key * 1000, 3),
                       "encapsulate": round(t_enc * 1000, 3),
                       "decapsulate": round(t_dec * 1000, 3)},
        "comparison": {"rsa_2048_public_key_bytes": 294,
                       "x25519_public_key_bytes": 32},
        "note": (
            "This is a real key encapsulation, not a simulation. Note the key "
            "sizes against X25519's 32 bytes -- that growth is the actual cost "
            "of migration, and it is why TLS handshake sizes are the practical "
            "obstacle rather than CPU time."
        ),
    }


def pqc_sign(algorithm: str = "ML-DSA-65", message: str = "hello",
             tamper: bool = False) -> dict:
    if not PQC_AVAILABLE:
        return {"available": False,
                "error": "quantcrypt is not installed. pip install quantcrypt"}
    import quantcrypt.dss as dss_mod
    cls = getattr(dss_mod, DSS_ALGOS[algorithm])
    d = cls()
    data = message.encode("utf-8") or b"hello"

    t0 = time.perf_counter(); pk, sk = d.keygen(); t_key = time.perf_counter() - t0
    t0 = time.perf_counter(); sig = d.sign(sk, data); t_sign = time.perf_counter() - t0

    checked = data if not tamper else (data + b"!")
    t0 = time.perf_counter()
    try:
        ok = bool(d.verify(pk, checked, sig))
    except Exception:
        ok = False
    t_ver = time.perf_counter() - t0

    return {
        "available": True, "algorithm": algorithm, "real_cryptography": True,
        **_info_for(algorithm),
        "message": message, "tampered": tamper,
        "public_key_bytes": len(pk), "secret_key_bytes": len(sk),
        "signature_bytes": len(sig),
        "signature_preview": sig[:32].hex(),
        "verified": ok,
        "timings_ms": {"keygen": round(t_key * 1000, 3),
                       "sign": round(t_sign * 1000, 3),
                       "verify": round(t_ver * 1000, 3)},
        "comparison": {"rsa_2048_signature_bytes": 256,
                       "ed25519_signature_bytes": 64},
        "note": (
            "Flip the tamper switch and verification fails on a single changed "
            "byte. SLH-DSA signatures are far larger and slower than the "
            "lattice ones, but rest on hash functions rather than lattice "
            "assumptions -- that diversity is deliberate insurance."
        ),
    }
