# Quantum Lab — what was added, and how to run it

The AI Insight Hub now has a third section at **`/quantum-lab`**, alongside the
hub and the diary. Everything that was already here is unchanged.

---

## Run it

Two terminals.

```bash
npm run dev        # hub + lab UI on :3000 (as before)
npm run dev:api    # the Python simulation API on :8000
```

The express dev server proxies `/api/quantum/*` to the Python process, so the
UI uses the same same-origin paths it will use in production. The lab degrades
gracefully if the API is not running — it says so rather than breaking.

First time only, for the Python side:

```bash
cd api
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r ../requirements.txt
```

## Deploy

`vercel` from the root. `vercel.json` routes `/api/quantum/*` to the Python
function and everything else to the SPA. No environment variables.

Comfortably inside the free Hobby tier: largest response 0.35 MB against a
4.5 MB limit, Python bundle ~100 MB against 500 MB, slowest endpoint 0.73 s
against 300 s.

---

## What was added

```
api/
  index.py                  Vercel entrypoint (ASGI + path normaliser)
  quantum/
    main.py                 routes, all under /api/quantum/*
    quantum.py              statevector sim: superposition, Bell, CHSH, Grover, Shor
    physics.py              1D Schrödinger solver for tunnelling
    crypto.py               BB84, E91, QRNG, and real PQC operations
src/
  useRoute.ts               tiny History API router — three real URLs
  quantum/
    QuantumLab.tsx          the page
    lib/                    api client, debounced hook, tips, chart colours
    components/             Kit, Concepts, Security
requirements.txt            Python dependencies
```

## What was changed in your files

| File | Change |
|---|---|
| `src/App.tsx` | Routing via `useRoute` instead of `currentView` state; Quantum Lab button in the nav and a CTA in the hero; diary and lab now lazy-loaded |
| `src/index.css` | Chart colour tokens appended; your existing tokens untouched |
| `server.ts` | Proxies `/api/quantum/*` to the Python dev server |
| `vercel.json` | Python function config and SPA rewrites |
| `package.json` | Added `recharts`, `@types/react`, `@types/react-dom`; added `dev:api` script |
| `tsconfig.json` | `strict: true` and an `include` array |
| `index.html` | OG image placeholder replaced |

---

## Things worth knowing

**`npm run lint` was already broken.** `@types/react` was missing from
`devDependencies`, so `tsc --noEmit` failed on every file. Added. It passes
cleanly now.

**The diary password is client-side.** `'sharathinsights'` is in the compiled
bundle and anyone can read it in devtools. Routing did not make this worse — a
direct hit on `/diary` still has to pass the check — but it is a speed bump,
not security. Fine if the diary is merely unlisted; not fine if the content is
genuinely private.

**`/api/insights` POST does not work on Vercel.** It only exists in
`server.ts`, which runs in development. In production the contribute form will
fail silently. Pre-existing, untouched, but you may want to know.

**Chart colours are not your UI accent tokens.** Your `--teal` and `--amber`
are tuned for text and glass edges; as chart fills on the dark canvas they fail
on lightness and chroma. The lab uses slightly deeper variants of the same hues
(`--chart-1/2/3`), validated for colour-vision-deficiency separation and
surface contrast in both themes. Same brand, legible charts.

**Bundle is code-split.** The lab pulls in recharts, so it loads on demand:
the hub ships 389 KB and the lab's 462 KB only downloads when someone opens it.
