import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Atom, Sun, Moon, ShieldCheck, Sparkles } from 'lucide-react';
import { get } from './lib/api';
import { useWarmup } from './lib/useApi';
import { useTheme } from '../useTheme';
import { Superposition, Entanglement, Tunnelling } from './components/Concepts';
import {
  ShorPanel, GroverPanel, Bb84Panel, E91Panel, QrngPanel, PqcPanel, Catalogue,
} from './components/Security';

type Tab = 'concepts' | 'security';

export default function QuantumLab({ onBack }: { onBack: () => void }) {
  const { theme, toggleTheme } = useTheme();
  const [tab, setTab] = useState<Tab>('concepts');
  const [health, setHealth] = useState<any>(null);
  const [cat, setCat] = useState<any>(null);
  useWarmup();

  useEffect(() => {
    get('/health').then(setHealth).catch(() => setHealth({ status: 'down' }));
    get('/algorithms').then(setCat).catch(() => null);
  }, []);

  const checking = health === null;
  const online = health?.status === 'ok';

  return (
    <div className="min-h-screen flex flex-col relative pt-28">
      <div className="atmosphere" />

      {/* Floating nav, matching the hub */}
      <header className="fixed top-6 left-0 right-0 z-40 px-6">
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-full max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4"
        >
          <button onClick={onBack}
                  className="flex items-center gap-2.5 pl-2 text-sm hover:opacity-80 transition-opacity">
            <ArrowLeft size={16} className="opacity-60" />
            <span className="hidden sm:inline text-dim">Back to the hub</span>
          </button>

          <div className="flex items-center gap-3">
            <span className="rounded-full border px-3 py-1.5 text-[11px] whitespace-nowrap"
                  style={checking
                    ? { borderColor: 'var(--glass-border)', background: 'var(--fill-1)', color: 'var(--ink-faint)' }
                    : online
                      ? { borderColor: 'color-mix(in srgb, var(--chart-good) 35%, transparent)', background: 'color-mix(in srgb, var(--chart-good) 10%, transparent)', color: 'var(--chart-good)' }
                      : { borderColor: 'color-mix(in srgb, var(--chart-bad) 35%, transparent)', background: 'color-mix(in srgb, var(--chart-bad) 10%, transparent)', color: 'var(--chart-bad)' }}>
              {checking ? 'connecting…' : online ? 'API online' : 'API offline'}
            </span>
            {health?.pqc_available === false && (
              <span className="hidden sm:inline rounded-full border px-3 py-1.5 text-[11px]"
                    style={{ borderColor: 'color-mix(in srgb, var(--chart-warn) 35%, transparent)',
                             background: 'color-mix(in srgb, var(--chart-warn) 10%, transparent)',
                             color: 'var(--chart-warn)' }}>
                PQC library missing
              </span>
            )}
            <button onClick={toggleTheme}
                    className="w-10 h-10 rounded-full glass-input hover:border-[var(--line-2)] flex items-center justify-center transition-colors shrink-0"
                    aria-label="Toggle light and dark theme">
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </motion.div>
      </header>

      <section className="px-6 z-10">
        <div className="max-w-7xl mx-auto w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="glass rounded-[2rem] p-10"
          >
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
                   style={{ background: 'linear-gradient(135deg, var(--violet), var(--teal))' }}>
                <Atom size={17} className="text-black/70" />
              </div>
              <span className="text-xs uppercase tracking-wider text-faint">Quantum Lab</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1] mb-6 max-w-3xl">
              What quantum breaks, and what actually defends.
            </h1>
            <p className="text-base leading-relaxed text-dim max-w-2xl">
              Three quantum concepts you can move with a slider, then the eight algorithms that
              decide the security question. Every number here is computed on demand — and the
              post-quantum cryptography is real, not simulated.
            </p>
            {!checking && !online && (
              <p className="mt-5 rounded-xl border px-4 py-3 text-xs leading-relaxed"
                 style={{ borderColor: 'color-mix(in srgb, var(--chart-bad) 35%, transparent)',
                          background: 'color-mix(in srgb, var(--chart-bad) 8%, transparent)',
                          color: 'var(--chart-bad)' }}>
                The simulation API is not responding. Running locally? Start it with{' '}
                <code className="font-mono" style={{ color: 'var(--violet)' }}>npm run dev:api</code>
              </p>
            )}
          </motion.div>
        </div>
      </section>

      <nav className="px-6 mt-6 z-10">
        <div className="glass rounded-full max-w-7xl mx-auto p-1.5 flex gap-1.5">
          {([
            ['concepts', 'Part 1 · Concepts', Sparkles],
            ['security', 'Part 2 · Security', ShieldCheck],
          ] as const).map(([id, label, Icon]) => (
            <button key={id} onClick={() => setTab(id)}
                    className="flex-1 rounded-full px-4 py-2.5 text-xs sm:text-sm font-medium transition-all flex items-center justify-center gap-2"
                    style={tab === id
                      ? { background: 'linear-gradient(135deg, var(--violet), var(--teal))', color: '#000' }
                      : { color: 'var(--ink-dim)' }}>
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </nav>

      <main className="flex-1 px-6 py-8 z-10">
        <div className="max-w-7xl mx-auto w-full space-y-7">
          {tab === 'concepts' ? (
            <>
              <Superposition />
              <Entanglement />
              <Tunnelling />
              <div className="glass rounded-[2rem] px-8 py-7"
                   style={{ borderColor: 'color-mix(in srgb, var(--teal) 30%, transparent)' }}>
                <h2 className="text-sm font-semibold" style={{ color: 'var(--teal)' }}>
                  The bridge to Part 2
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-dim max-w-3xl">
                  Superposition and entanglement are not just curiosities. An unknown quantum
                  state cannot be copied, and measuring it changes it. Those two facts are the
                  entire basis of quantum key distribution — and they are why an eavesdropper on
                  a quantum channel cannot hide. Tunnelling, for all its visual appeal, plays no
                  part in any of this.
                </p>
              </div>
            </>
          ) : (
            <>
              <Catalogue data={cat} />
              <ShorPanel />
              <GroverPanel />
              <Bb84Panel />
              <E91Panel />
              <QrngPanel />
              <PqcPanel />
            </>
          )}
        </div>
      </main>

      <footer className="px-6 pb-10 z-10">
        <div className="max-w-7xl mx-auto w-full glass rounded-[2rem] px-8 py-6 text-xs leading-relaxed text-faint space-y-2.5">
          <p>
            Simulations run in NumPy on the CPU — the cost doubles with every qubit, which is
            precisely why real quantum hardware matters. Post-quantum operations use the NIST
            standards published 13 August 2024 and are genuine, via the PQClean reference
            implementations.
          </p>
          <p>
            Nothing here demonstrates that RSA is broken. Factoring 15 on a simulator is a
            teaching exercise; a 2048-bit key needs millions of physical qubits that do not
            exist. The practical risk today is traffic recorded now and decrypted later.
          </p>
        </div>
      </footer>
    </div>
  );
}
