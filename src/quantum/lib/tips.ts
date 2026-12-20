/** Rotating tips shown while a request is in flight.
 *  Each one teaches something real about the module being loaded. */

export const TIPS: Record<string, string[]> = {
  superposition: [
    "A qubit is not secretly a 0 or a 1. Until measured it has no definite value at all — and experiment, not philosophy, settles that.",
    "Amplitudes can be negative. Probabilities never can. That one difference is where all quantum speedup comes from.",
    "The Bloch sphere has every possible single-qubit state on its surface. Points inside it represent states mixed with classical uncertainty.",
    "Measurement is irreversible. Once a qubit gives you a 0, the superposition is gone and no later operation brings it back.",
    "Two Hadamards in a row cancel out. Two coin flips never do. That is interference, visible in three lines of code.",
  ],
  entanglement: [
    "Einstein called it 'spooky action at a distance' and thought it meant quantum mechanics was incomplete. Experiment has sided against him since 1972.",
    "Entanglement carries no signal. Alice's outcomes look random no matter what Bob does, so nothing travels faster than light.",
    "The 2022 Nobel Prize in Physics went to Aspect, Clauser and Zeilinger for experiments on exactly this inequality.",
    "A Bell pair measured in the same basis always agrees. Rotate one detector and the correlation falls off as the cosine of the angle.",
    "The classical bound of 2 is a theorem about any theory with pre-set local answers — not just about one failed model.",
  ],
  tunnelling: [
    "Solving the Schrödinger equation by splitting it into kinetic and potential steps, alternating in position and momentum space.",
    "Transmission falls off exponentially with barrier width. Doubling the width can cut the odds by orders of magnitude.",
    "Flash memory works by tunnelling electrons through an insulating layer. Thin it too far and the data leaks out.",
    "A particle with more energy than the barrier can still bounce off it. Quantum reflection has no classical counterpart either.",
    "Alpha decay was the first thing tunnelling explained, in 1928. Gamow worked it out before anyone had seen a transistor.",
  ],
  shor: [
    "Shor's algorithm does not 'try all factors at once'. It finds the period of a repeating sequence, and the factors fall out of that.",
    "The quantum part is one step: the Fourier transform that turns a period into a measurable peak. Everything around it is ordinary arithmetic.",
    "RSA-2048 is estimated to need around 20 million noisy physical qubits. The largest machines today have a few thousand.",
    "Peter Shor published this in 1994 — thirty years before anyone could run it on a number worth factoring.",
    "Factoring 15 on a simulator proves the mechanism works. It says nothing about whether your bank is in trouble.",
  ],
  grover: [
    "Grover gives a square-root speedup, not an exponential one. 1 million items becomes 1,000 queries, not 20.",
    "Run too many iterations and the probability goes back down. The amplitude rotates past the target and keeps going.",
    "For symmetric crypto this means doubling your key length. AES-256 was already fine, which is why nobody panics about Grover.",
    "Grover is provably optimal. No quantum algorithm can search an unstructured list faster than √N.",
  ],
  bb84: [
    "The no-cloning theorem is the whole security argument: you cannot copy an unknown quantum state, so you cannot tap the line silently.",
    "Alice and Bob throw away about half their bits — the ones where their random basis choices disagreed. That waste is the price of detection.",
    "Full interception pushes the error rate to 25%. Real systems abort around 11%, leaving room for ordinary hardware noise.",
    "BB84 is from 1984, which makes it older than most of the classical cryptography it is meant to replace.",
    "Quantum key distribution protects the link. It does nothing for the data sitting at either end — a point vendors tend to skip.",
  ],
  e91: [
    "E91 does something BB84 cannot: it verifies security by testing physics, rather than trusting the hardware behaved.",
    "An eavesdropper who measures an entangled pair collapses it. The Bell violation disappears and the S value drops below 2.",
    "Artur Ekert was a doctoral student when he published this in 1991.",
    "Device-independent cryptography grew out of this idea: security guarantees that hold even if you bought your equipment from your adversary.",
  ],
  qrng: [
    "No statistical test can prove randomness. A good pseudorandom generator passes every one of them while being entirely determined by its seed.",
    "The quantum claim is different in kind: the outcome is undetermined before measurement, not merely hard to compute.",
    "Weak randomness has broken more real systems than weak algorithms. Debian's OpenSSL bug in 2008 cut the keyspace to 32,768 possibilities.",
    "Commercial quantum random number generators have existed for over a decade and are the one quantum product with a clear present-day case.",
  ],
  pqc: [
    "Running real cryptography now — the PQClean reference implementations of the NIST standards, not a simulation.",
    "ML-KEM is Kyber renamed. ML-DSA is Dilithium. NIST renamed them on standardisation, which trips up a lot of search results.",
    "SLH-DSA signatures are roughly 50 KB against Ed25519's 64 bytes. That size is the real migration cost, not CPU time.",
    "Three standards published on 13 August 2024 — FIPS 203, 204 and 205 — after eight years of public competition.",
    "The reason SLH-DSA exists despite being slow: it rests on hash functions. If lattice maths ever falls, it survives.",
    "Harvest-now-decrypt-later is the actual threat model. Traffic recorded today could be read whenever a capable machine arrives.",
  ],
  default: [
    "Simulating n qubits needs 2ⁿ complex numbers. Thirty qubits is 16 GB of memory — which is exactly why real hardware matters.",
    "Every number on this page is computed on demand. Nothing is cached or precomputed.",
    "Waking the server — the first request after an idle period has to start a Python process.",
  ],
};

export function tipsFor(key: string): string[] {
  return TIPS[key] ?? TIPS.default;
}
