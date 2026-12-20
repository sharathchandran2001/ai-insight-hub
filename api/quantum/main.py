"""Quantum Concepts Lab -- API.

Part 1  Concepts   superposition, entanglement, no-cloning, tunnelling
Part 2  Security   what quantum breaks / offers / what actually defends
"""
from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import crypto, physics, quantum

app = FastAPI(
    title="Quantum Concepts Lab API",
    version="1.0.0",
    description="Simulations behind the quantum concepts and PQC teaching UI.",
)

# Deployed on Vercel the UI and API share an origin, so CORS is unnecessary.
# Locally the Next.js dev server runs on :3000 and needs it.
if os.environ.get("VERCEL") != "1":
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


# ----------------------------- request models -----------------------------
class SuperpositionReq(BaseModel):
    theta: float = Field(1.5708, ge=0, le=3.14159265, description="Polar angle (rad)")
    phi: float = Field(0.0, ge=-6.2832, le=6.2832, description="Phase (rad)")
    shots: int = Field(1000, ge=1, le=100_000)


class BellReq(BaseModel):
    state: str = Field("phi_plus", pattern="^(phi_plus|phi_minus|psi_plus|psi_minus)$")
    angle_a: float = 0.0
    angle_b: float = 0.0
    shots: int = Field(1000, ge=1, le=100_000)


class ChshReq(BaseModel):
    shots: int = Field(2000, ge=100, le=100_000)


class GroverReq(BaseModel):
    n_qubits: int = Field(4, ge=1, le=14)
    marked: int = Field(11, ge=0)
    iterations: int | None = Field(None, ge=0, le=200)


class ShorReq(BaseModel):
    N: int = Field(15, ge=3, le=255)
    a: int = Field(7, ge=2)
    n_count: int = Field(8, ge=4, le=12)
    shots: int = Field(512, ge=32, le=8192)


class TunnelReq(BaseModel):
    barrier_height: float = Field(1.0, gt=0, le=20)
    barrier_width: float = Field(1.0, gt=0, le=10)
    energy: float = Field(0.5, gt=0, le=20)
    n_frames: int = Field(60, ge=10, le=160)


class Bb84Req(BaseModel):
    n_bits: int = Field(1024, ge=32, le=100_000)
    eve_rate: float = Field(0.0, ge=0.0, le=1.0)


class E91Req(BaseModel):
    n_pairs: int = Field(2000, ge=100, le=100_000)
    eve_rate: float = Field(0.0, ge=0.0, le=1.0)


class QrngReq(BaseModel):
    n_bits: int = Field(4096, ge=256, le=200_000)


class KemReq(BaseModel):
    algorithm: str = Field("ML-KEM-768")
    nonce: int = 0          # client-side cache-buster to force fresh keys


class SignReq(BaseModel):
    algorithm: str = Field("ML-DSA-65")
    message: str = Field("The quick brown fox", max_length=4096)
    tamper: bool = False
    nonce: int = 0          # client-side cache-buster to force fresh keys


# ------------------------------- endpoints --------------------------------
@app.get("/api/quantum/health")
def health() -> dict:
    return {"status": "ok", "pqc_available": crypto.PQC_AVAILABLE,
            "version": app.version}


@app.post("/api/quantum/superposition")
def api_superposition(req: SuperpositionReq) -> dict:
    return quantum.superposition(req.theta, req.phi, req.shots)


@app.post("/api/quantum/interference")
def api_interference(req: SuperpositionReq) -> dict:
    return quantum.interference(req.theta, req.phi, req.shots)


@app.post("/api/quantum/entanglement/bell")
def api_bell(req: BellReq) -> dict:
    return quantum.bell_pair(req.state, req.angle_a, req.angle_b, req.shots)


@app.post("/api/quantum/entanglement/chsh")
def api_chsh(req: ChshReq) -> dict:
    return quantum.chsh(req.shots)


@app.post("/api/quantum/tunnelling")
def api_tunnelling(req: TunnelReq) -> dict:
    return physics.tunnel(req.barrier_height, req.barrier_width,
                          req.energy, n_frames=req.n_frames)


@app.post("/api/quantum/algorithms/grover")
def api_grover(req: GroverReq) -> dict:
    try:
        return quantum.grover(req.n_qubits, req.marked, req.iterations)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/quantum/algorithms/shor")
def api_shor(req: ShorReq) -> dict:
    try:
        return quantum.shor(req.N, req.a, req.n_count, req.shots)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/quantum/algorithms/bb84")
def api_bb84(req: Bb84Req) -> dict:
    return crypto.bb84(req.n_bits, req.eve_rate)


@app.post("/api/quantum/algorithms/e91")
def api_e91(req: E91Req) -> dict:
    return crypto.e91(req.n_pairs, req.eve_rate)


@app.post("/api/quantum/algorithms/qrng")
def api_qrng(req: QrngReq) -> dict:
    return crypto.qrng(req.n_bits)


@app.post("/api/quantum/algorithms/kem")
def api_kem(req: KemReq) -> dict:
    if req.algorithm not in crypto.KEM_ALGOS:
        raise HTTPException(400, f"Unknown KEM. Choose from {list(crypto.KEM_ALGOS)}")
    return crypto.pqc_kem(req.algorithm)


@app.post("/api/quantum/algorithms/sign")
def api_sign(req: SignReq) -> dict:
    if req.algorithm not in crypto.DSS_ALGOS:
        raise HTTPException(400, f"Unknown signature algorithm. "
                                 f"Choose from {list(crypto.DSS_ALGOS)}")
    return crypto.pqc_sign(req.algorithm, req.message, req.tamper)


@app.get("/api/quantum/algorithms")
def api_algorithm_catalogue() -> dict:
    """The eight, grouped. The grouping is the lesson."""
    return {
        "groups": [
            {
                "id": "breaks",
                "title": "What quantum breaks",
                "summary": "Two algorithms are why post-quantum migration is happening at all.",
                "items": [
                    {"name": "Shor's algorithm", "year": 1994, "endpoint": "/api/quantum/algorithms/shor",
                     "target": "RSA, Diffie-Hellman, elliptic curve",
                     "impact": "Exponential speedup. Breaks public-key crypto outright, given a big enough machine.",
                     "status": "Simulated here on tiny numbers. No machine exists that can factor real keys."},
                    {"name": "Grover's algorithm", "year": 1996, "endpoint": "/api/quantum/algorithms/grover",
                     "target": "AES, SHA-2, symmetric primitives",
                     "impact": "Square-root speedup only. An n-bit key behaves like n/2 bits.",
                     "status": "Mitigated by doubling key length. AES-256 remains sound."},
                ],
            },
            {
                "id": "offers",
                "title": "What quantum offers",
                "summary": "Security from physics rather than from a hardness assumption. Needs special hardware.",
                "items": [
                    {"name": "BB84", "year": 1984, "endpoint": "/api/quantum/algorithms/bb84",
                     "target": "Key distribution over a quantum channel",
                     "impact": "Eavesdropping is detectable, because measuring an unknown state disturbs it.",
                     "status": "Deployed in niche links. Protects the link, not the endpoints."},
                    {"name": "E91", "year": 1991, "endpoint": "/api/quantum/algorithms/e91",
                     "target": "Entanglement-based key distribution",
                     "impact": "A Bell test certifies that nobody intercepted the pairs.",
                     "status": "Research and specialised deployments."},
                    {"name": "QRNG", "year": None, "endpoint": "/api/quantum/algorithms/qrng",
                     "target": "Random number generation",
                     "impact": "Unpredictable in principle, not merely hard to predict.",
                     "status": "Commercially available today and genuinely useful."},
                ],
            },
            {
                "id": "defends",
                "title": "What actually defends",
                "summary": "Classical mathematics that quantum computers are not known to break. Deployable now, on hardware you already own.",
                "items": [
                    {"name": "ML-KEM (Kyber)", "standard": "FIPS 203", "endpoint": "/api/quantum/algorithms/kem",
                     "target": "Key establishment", "family": "Module lattice",
                     "impact": "The main replacement for RSA and ECDH key exchange.",
                     "status": "Published 13 Aug 2024. Deploy now."},
                    {"name": "ML-DSA (Dilithium)", "standard": "FIPS 204", "endpoint": "/api/quantum/algorithms/sign",
                     "target": "Digital signatures", "family": "Module lattice",
                     "impact": "The primary signature recommendation.",
                     "status": "Published 13 Aug 2024. Deploy now."},
                    {"name": "SLH-DSA (SPHINCS+)", "standard": "FIPS 205", "endpoint": "/api/quantum/algorithms/sign",
                     "target": "Digital signatures", "family": "Hash-based",
                     "impact": "Large and slow, but rests on hashing rather than lattices. Deliberate diversification.",
                     "status": "Published 13 Aug 2024."},
                ],
            },
        ],
        "also_coming": [
            {"name": "FN-DSA (Falcon)", "standard": "FIPS 206",
             "status": "In development. Smaller signatures than ML-DSA."},
            {"name": "HQC", "standard": "FIPS pending",
             "status": "Selected March 2025 as a backup KEM to ML-KEM, on code-based maths."},
        ],
        "takeaway": (
            "The defence against quantum computers is classical mathematics, "
            "not quantum technology. Most people assume you fight quantum with "
            "quantum. The standards that will actually carry the internet "
            "through this run on the laptop you already have."
        ),
    }
