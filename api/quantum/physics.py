"""Quantum tunnelling: a 1D wavepacket meeting a barrier.

Solved with the split-step Fourier method on the time-dependent Schrodinger
equation, in natural units (hbar = m = 1).

Tunnelling is the bonus module. It is genuine quantum mechanics and it is why
flash memory, scanning tunnelling microscopes and quantum annealers work --
but unlike superposition and entanglement it has no role in cryptography.
Kept here because it is the most visually convincing of the three.
"""
from __future__ import annotations

import numpy as np


def tunnel(barrier_height: float = 1.0, barrier_width: float = 0.5,
           energy: float = 1.0, n_grid: int = 512, n_frames: int = 60,
           steps_per_frame: int = 30) -> dict:
    x_min, x_max = -20.0, 20.0
    x = np.linspace(x_min, x_max, n_grid, endpoint=False)
    dx = x[1] - x[0]

    # Barrier centred on the origin
    half = barrier_width / 2.0
    v = np.where(np.abs(x) <= half, barrier_height, 0.0)

    # Incoming Gaussian wavepacket, travelling right
    k0 = np.sqrt(2.0 * energy)
    x0, sigma = -8.0, 1.2
    psi = np.exp(-((x - x0) ** 2) / (2 * sigma ** 2)) * np.exp(1j * k0 * x)
    psi = psi.astype(complex)
    psi /= np.sqrt(np.sum(np.abs(psi) ** 2) * dx)

    # Run long enough for the packet to cross the barrier and separate.
    # Group velocity is k0 (hbar = m = 1), so time ~ distance / speed.
    travel = abs(x0) + 10.0
    total_time = travel / max(k0, 0.25)
    dt = total_time / (n_frames * steps_per_frame)

    k = 2.0 * np.pi * np.fft.fftfreq(n_grid, d=dx)
    half_v = np.exp(-0.5j * v * dt)
    kin = np.exp(-0.5j * (k ** 2) * dt)

    stride = max(1, n_grid // 200)
    frames = []

    def density():
        d = np.abs(psi) ** 2
        return [round(float(val), 6) for val in d[::stride]]

    frames.append(density())
    for _ in range(n_frames):
        for _ in range(steps_per_frame):
            psi_ = half_v * psi
            psi_ = np.fft.ifft(kin * np.fft.fft(psi_))
            psi = half_v * psi_
        frames.append(density())

    dens = np.abs(psi) ** 2
    transmitted = float(np.sum(dens[x > half]) * dx)
    reflected = float(np.sum(dens[x < -half]) * dx)
    inside = float(np.sum(dens[np.abs(x) <= half]) * dx)
    total = transmitted + reflected + inside

    return {
        "x": [round(float(val), 4) for val in x[::stride]],
        "barrier": [round(float(val), 4) for val in v[::stride]],
        "frames": frames,
        "barrier_height": barrier_height,
        "barrier_width": barrier_width,
        "energy": energy,
        "transmission": transmitted / total if total else 0.0,
        "reflection": reflected / total if total else 0.0,
        "classically_allowed": bool(energy > barrier_height),
        "norm_check": round(total, 5),
        "note": (
            "Set the energy below the barrier height and part of the packet "
            "still appears on the far side. A classical ball with that energy "
            "would always bounce back. Transmission falls off exponentially "
            "with barrier width, which is why a nanometre matters in chip design."
        ),
    }
