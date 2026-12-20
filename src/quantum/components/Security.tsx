import { useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, ResponsiveContainer,
  Tooltip, Cell, ReferenceLine, Legend,
} from 'recharts';
import { RotateCcw, KeyRound } from 'lucide-react';
import { useApi } from '../lib/useApi';
import { useChartColors } from '../lib/useChartColors';
import {
  Panel, Badge, Slider, Stat, Chips, Toggle, Note, ErrorBox,
  Progress, RefreshBar, tooltipStyle,
} from './Kit';

/* ============================ BREAKS ============================== */
type Shor = {
  N: number; a: number; period?: number | null; factors?: number[] | null;
  total_qubits?: number; distribution?: number[];
  top_peaks?: { measured: number; probability: number }[];
  reality_check?: string; lucky_factor?: number;
};

export function ShorPanel() {
  const [n, setN] = useState(15);
  const [a, setA] = useState(7);
  const c = useChartColors();
  const { data: d, loading, error, elapsed } =
    useApi<Shor>('/algorithms/shor', { N: n, a, n_count: 8, shots: 512 }, { debounceMs: 300 });

  if (error) return <Panel title="Shor's algorithm"><ErrorBox message={error} /></Panel>;
  if (!d) return <Panel title="Shor's algorithm"><Progress topic="shor" elapsed={elapsed} expected={1.5} /></Panel>;

  const lucky = d.lucky_factor !== undefined;
  const options = [15, 21, 33, 35, 39, 51, 55, 57];

  return (
    <Panel
      title="Shor's algorithm · 1994"
      subtitle="Factoring by finding the period of aˣ mod N. This is the one that breaks RSA and elliptic curve — the reason post-quantum migration is happening at all."
      badge={<Badge kind="breaks">breaks · public-key crypto</Badge>}
    >
      <RefreshBar active={loading} />
      <div className="grid gap-7 lg:grid-cols-[280px_1fr]">
        <div className="space-y-5">
          <div>
            <div className="mb-2 text-xs text-dim">Number to factor</div>
            <Chips options={options.map(String)} value={String(n)} onChange={(v) => setN(Number(v))} />
          </div>
          <Slider label="base  a" value={a} min={2} max={Math.max(3, n - 1)} step={1} onChange={setA} />
          <Stat label="Period  r" value={lucky ? 'skipped' : (d.period ?? 'not found')}
                tone={lucky ? 'warn' : d.period ? 'good' : 'warn'}
                hint={lucky ? 'classical gcd was enough' : undefined} />
          <Stat label="Factors"
                value={lucky ? `${d.lucky_factor} × ${d.N / (d.lucky_factor as number)}`
                             : d.factors ? d.factors.join(' × ') : '—'}
                tone={lucky ? 'warn' : d.factors ? 'good' : 'warn'}
                hint={lucky ? 'found classically' : d.factors ? `= ${d.N}` : 'try another base a'} />
          <Stat label="Qubits simulated" value={lucky ? '0' : (d.total_qubits ?? '—')} />
        </div>

        {lucky ? (
          <div className="glass-input rounded-2xl p-7 flex flex-col justify-center"
               style={{ borderColor: 'color-mix(in srgb, var(--chart-warn) 35%, transparent)' }}>
            <div className="text-sm font-semibold" style={{ color: 'var(--chart-warn)' }}>
              No quantum step needed for this base
            </div>
            <p className="mt-3 text-sm leading-relaxed text-dim">
              gcd({d.a}, {d.N}) = {d.lucky_factor}, so they already share a factor. Euclid's
              algorithm — about 300 BC — factors {d.N} as{' '}
              <span className="font-mono" style={{ color: 'var(--chart-warn)' }}>
                {d.lucky_factor} × {d.N / (d.lucky_factor as number)}
              </span>{' '}
              in microseconds. Shor is only invoked when that shortcut fails, which for real RSA
              keys it essentially always does.
            </p>
            <p className="mt-3 text-sm text-dim">
              Move the <span style={{ color: 'var(--violet)' }}>base a</span> slider to a value
              coprime with {d.N} to run the quantum path.
            </p>
          </div>
        ) : (
          <div>
            <div className="mb-2 text-[10px] uppercase tracking-wider text-faint">
              Counting register after the QFT — the peaks reveal the period
            </div>
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={(d.distribution ?? []).map((p, i) => ({ i, p }))}
                        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <XAxis dataKey="i" stroke={c['chart-axis']} fontSize={10} interval={31} tickLine={false} axisLine={false} />
                <YAxis stroke={c['chart-axis']} fontSize={11} tickLine={false} axisLine={false} width={44} />
                <Tooltip contentStyle={tooltipStyle(c)} cursor={{ fill: c['chart-grid'] }}
                         formatter={(v: number) => [v.toFixed(5), 'probability']} />
                <Bar dataKey="p" fill={c['chart-1']} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-3 font-mono text-[11px] text-faint">
              top peaks: {(d.top_peaks ?? []).slice(0, 5).map((p) => p.measured).join(', ')}
            </div>
          </div>
        )}
      </div>

      <Note kind="warn">
        <strong>Read this before you quote the demo:</strong>{' '}
        {d.reality_check ?? 'Shor only matters where classical shortcuts fail. This simulation factors two-digit numbers; a 2048-bit RSA key needs on the order of 20 million noisy physical qubits, and nothing close to that exists.'}
      </Note>
    </Panel>
  );
}

type Grover = {
  n_items: number; marked: number; iterations_run: number; optimal_iterations: number;
  classical_average_queries: number; final_probability: number;
  history: { iteration: number; p_marked: number }[]; distribution: number[]; note: string;
};

export function GroverPanel() {
  const [nq, setNq] = useState(5);
  const [marked, setMarked] = useState(13);
  const [iters, setIters] = useState<number | null>(null);
  const c = useChartColors();
  const { data: d, loading, error, elapsed } = useApi<Grover>('/algorithms/grover',
    { n_qubits: nq, marked: Math.min(marked, 2 ** nq - 1), iterations: iters });

  if (error) return <Panel title="Grover's algorithm"><ErrorBox message={error} /></Panel>;
  if (!d) return <Panel title="Grover's algorithm"><Progress topic="grover" elapsed={elapsed} /></Panel>;

  return (
    <Panel
      title="Grover's algorithm · 1996"
      subtitle="Searching an unsorted list. Classically you check half the entries on average; Grover needs about √N. A square-root speedup — real, but not the one people fear."
      badge={<Badge kind="breaks">breaks · symmetric crypto</Badge>}
    >
      <RefreshBar active={loading} />
      <div className="grid gap-7 lg:grid-cols-[280px_1fr]">
        <div className="space-y-5">
          <Slider label="qubits" value={nq} min={2} max={10} step={1}
                  onChange={(v) => { setNq(v); setMarked(Math.min(marked, 2 ** v - 1)); }}
                  format={(v) => `${v}  (${2 ** v} items)`} />
          <Slider label="hidden item" value={Math.min(marked, 2 ** nq - 1)} min={0} max={2 ** nq - 1} step={1} onChange={setMarked} />
          <Slider label="iterations" value={iters ?? d.optimal_iterations} min={0}
                  max={Math.max(2, d.optimal_iterations * 3)} step={1} onChange={setIters}
                  format={(v) => `${v}${v === d.optimal_iterations ? '  (optimal)' : ''}`} />
          <button onClick={() => setIters(null)}
                  className="glass-input rounded-full px-4 py-2 text-xs flex items-center gap-2 hover:border-[var(--line-2)] transition-colors">
            <RotateCcw size={12} /> Reset to optimal
          </button>
          <Stat label="Quantum queries" value={d.iterations_run} tone="good" />
          <Stat label="Classical average" value={d.classical_average_queries} />
          <Stat label="Success probability" value={`${(d.final_probability * 100).toFixed(1)}%`}
                tone={d.final_probability > 0.8 ? 'good' : 'warn'} />
        </div>

        <div className="space-y-6">
          <div>
            <div className="mb-2 text-[10px] uppercase tracking-wider text-faint">
              Probability on the hidden item, per iteration
            </div>
            <ResponsiveContainer width="100%" height={170}>
              <LineChart data={d.history} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <XAxis dataKey="iteration" stroke={c['chart-axis']} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 1]} stroke={c['chart-axis']} fontSize={11} tickLine={false} axisLine={false} width={38} />
                <Tooltip contentStyle={tooltipStyle(c)}
                         formatter={(v: number) => [v.toFixed(4), 'P(found)']} />
                <Line type="monotone" dataKey="p_marked" stroke={c['chart-2']} strokeWidth={2}
                      dot={{ r: 4, fill: c['chart-2'], strokeWidth: 0 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div>
            <div className="mb-2 text-[10px] uppercase tracking-wider text-faint">
              Final distribution — the hidden item is highlighted
            </div>
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={d.distribution.map((p, i) => ({ i, p }))}
                        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <XAxis dataKey="i" stroke={c['chart-axis']} fontSize={10} tickLine={false} axisLine={false}
                       interval={Math.max(0, Math.floor(d.n_items / 16) - 1)} />
                <YAxis domain={[0, 1]} stroke={c['chart-axis']} fontSize={11} tickLine={false} axisLine={false} width={38} />
                <Tooltip contentStyle={tooltipStyle(c)} cursor={{ fill: c['chart-grid'] }}
                         formatter={(v: number) => [v.toFixed(4), 'probability']} />
                <Bar dataKey="p">
                  {d.distribution.map((_, i) => (
                    <Cell key={i} fill={i === d.marked ? c['chart-good'] : c['chart-inert']} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <Note>
        <strong style={{ color: 'var(--ink)' }}>Push the iteration slider past optimal</strong> and
        the probability falls again — over-rotating walks the amplitude back past the target.
        {' '}{d.note}
      </Note>
    </Panel>
  );
}

/* ============================ OFFERS ============================== */
type Bb84 = {
  n_sifted: number; qber: number; final_key_bits: number; aborted: boolean; verdict: string;
  sample: { index: number; alice_bit: number; alice_basis: string; eve_measured: boolean;
            bob_basis: string; bob_bit: number; kept: boolean; mismatch: boolean }[];
};

export function Bb84Panel() {
  const [eve, setEve] = useState(0);
  const [bits, setBits] = useState(2048);
  const c = useChartColors();
  const { data: d, loading, error, elapsed } = useApi<Bb84>('/algorithms/bb84', { n_bits: bits, eve_rate: eve });

  if (error) return <Panel title="BB84"><ErrorBox message={error} /></Panel>;
  if (!d) return <Panel title="BB84"><Progress topic="bb84" elapsed={elapsed} /></Panel>;

  return (
    <Panel
      title="BB84 · 1984 — no-cloning in action"
      subtitle="Alice sends single photons in randomly chosen bases. Eve cannot copy an unknown quantum state, so to learn anything she must measure — and measuring in the wrong basis scrambles the bit. Her presence shows up as errors."
      badge={<Badge kind="offers">offers · key distribution</Badge>}
    >
      <RefreshBar active={loading} />
      <div className="grid gap-7 lg:grid-cols-[300px_1fr]">
        <div className="space-y-5">
          <Slider label="Eve intercepts" value={eve} min={0} max={1} step={0.05}
                  onChange={setEve} format={(v) => `${(v * 100).toFixed(0)}% of photons`} />
          <Slider label="photons sent" value={bits} min={256} max={20000} step={256}
                  onChange={setBits} format={(v) => v.toLocaleString()} />
          <Stat label="Error rate (QBER)" value={`${(d.qber * 100).toFixed(2)}%`}
                tone={d.aborted ? 'bad' : d.qber > 0.03 ? 'warn' : 'good'}
                hint="abort above 11%" />
          <Stat label="Sifted bits" value={d.n_sifted.toLocaleString()} hint="bases happened to match" />
          <Stat label="Final key" value={d.aborted ? 'discarded' : `${d.final_key_bits} bits`}
                tone={d.aborted ? 'bad' : 'good'} />
          <div className="rounded-2xl border px-4 py-3 text-xs leading-relaxed"
               style={d.aborted
                 ? { borderColor: 'color-mix(in srgb, var(--chart-bad) 35%, transparent)', background: 'color-mix(in srgb, var(--chart-bad) 8%, transparent)', color: 'var(--chart-bad)' }
                 : { borderColor: 'color-mix(in srgb, var(--chart-good) 35%, transparent)', background: 'color-mix(in srgb, var(--chart-good) 8%, transparent)', color: 'var(--chart-good)' }}>
            {d.verdict}
          </div>
        </div>

        <div>
          <ResponsiveContainer width="100%" height={110}>
            <BarChart data={[{ name: 'QBER', value: d.qber }]} layout="vertical"
                      margin={{ top: 24, right: 34, bottom: 0, left: 0 }}>
              <XAxis type="number" domain={[0, 0.3]} stroke={c['chart-axis']} fontSize={11}
                     tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" hide />
              <ReferenceLine x={0.11} stroke={c['chart-bad']} strokeDasharray="4 4"
                             label={{ value: 'abort 11%', fill: c['chart-bad'], fontSize: 10, position: 'top' }} />
              <ReferenceLine x={0.25} stroke={c['chart-warn']} strokeDasharray="4 4"
                             label={{ value: 'full tap 25%', fill: c['chart-warn'], fontSize: 10, position: 'top' }} />
              <Bar dataKey="value" barSize={26} radius={[0, 4, 4, 0]}
                   fill={d.aborted ? c['chart-bad'] : c['chart-good']} />
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-2 overflow-x-auto glass-input rounded-2xl">
            <table className="w-full font-mono text-[11px]">
              <caption className="sr-only">Sample of the BB84 exchange, bit by bit</caption>
              <thead className="text-faint">
                <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                  {['#', 'Alice', 'basis', 'Eve?', 'Bob basis', 'Bob', 'result'].map((h) => (
                    <th key={h} scope="col" className="px-3 py-2 text-left font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {d.sample.map((r) => (
                  <tr key={r.index} style={{ borderTop: '1px solid var(--glass-border)' }}>
                    <td className="px-3 py-1 text-faint">{r.index}</td>
                    <td className="px-3" style={{ color: 'var(--violet)' }}>{r.alice_bit}</td>
                    <td className="px-3 text-dim">{r.alice_basis}</td>
                    <td className="px-3">{r.eve_measured
                      ? <span style={{ color: 'var(--chart-bad)' }}>tapped</span>
                      : <span className="text-faint">—</span>}</td>
                    <td className="px-3 text-dim">{r.bob_basis}</td>
                    <td className="px-3" style={{ color: 'var(--violet)' }}>{r.bob_bit}</td>
                    <td className="px-3">{!r.kept
                      ? <span className="text-faint">discarded</span>
                      : r.mismatch
                        ? <span style={{ color: 'var(--chart-bad)' }}>MISMATCH</span>
                        : <span style={{ color: 'var(--chart-good)' }}>ok</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <Note>
        <strong style={{ color: 'var(--ink)' }}>Slide Eve to 100%</strong> and the error rate
        climbs to about 25%, far past the 11% abort line. There is no passive wiretap on this
        channel — learning the bits is what exposes the eavesdropper. That guarantee comes from
        physics rather than a hardness assumption, but it needs special hardware and protects
        only the link, not the data sitting at either end.
      </Note>
    </Panel>
  );
}

type E91 = { S: number; secure: boolean; verdict: string; key_bits_available: number; correlations: Record<string, number> };

export function E91Panel() {
  const [eve, setEve] = useState(0);
  const [pairs, setPairs] = useState(4000);
  const c = useChartColors();
  const { data: d, loading, error, elapsed } = useApi<E91>('/algorithms/e91', { n_pairs: pairs, eve_rate: eve });

  if (error) return <Panel title="E91"><ErrorBox message={error} /></Panel>;
  if (!d) return <Panel title="E91"><Progress topic="e91" elapsed={elapsed} /></Panel>;

  return (
    <Panel
      title="E91 · 1991 — the Bell test as a security check"
      subtitle="Alice and Bob share entangled pairs. Before trusting the key they run the CHSH test from Part 1. Eve cannot intercept without collapsing the entanglement, and the S value gives her away."
      badge={<Badge kind="offers">offers · key distribution</Badge>}
    >
      <RefreshBar active={loading} />
      <div className="grid gap-7 lg:grid-cols-[300px_1fr]">
        <div className="space-y-5">
          <Slider label="Eve intercepts" value={eve} min={0} max={1} step={0.05}
                  onChange={setEve} format={(v) => `${(v * 100).toFixed(0)}% of pairs`} />
          <Slider label="entangled pairs" value={pairs} min={500} max={20000} step={500}
                  onChange={setPairs} format={(v) => v.toLocaleString()} />
          <Stat label="Bell parameter S" value={d.S.toFixed(3)} tone={d.secure ? 'good' : 'bad'}
                hint="classical ≤ 2 · quantum ≤ 2.83" />
          <Stat label="Key bits available" value={d.key_bits_available.toLocaleString()} />
          <div className="rounded-2xl border px-4 py-3 text-xs leading-relaxed"
               style={d.secure
                 ? { borderColor: 'color-mix(in srgb, var(--chart-good) 35%, transparent)', background: 'color-mix(in srgb, var(--chart-good) 8%, transparent)', color: 'var(--chart-good)' }
                 : { borderColor: 'color-mix(in srgb, var(--chart-bad) 35%, transparent)', background: 'color-mix(in srgb, var(--chart-bad) 8%, transparent)', color: 'var(--chart-bad)' }}>
            {d.verdict}
          </div>
        </div>
        <div>
          <ResponsiveContainer width="100%" height={130}>
            <BarChart data={[{ name: 'S', value: Math.abs(d.S) }]} layout="vertical"
                      margin={{ top: 24, right: 34, bottom: 0, left: 0 }}>
              <XAxis type="number" domain={[0, 3]} stroke={c['chart-axis']} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" hide />
              <ReferenceLine x={2} stroke={c['chart-bad']} strokeDasharray="4 4"
                             label={{ value: 'security threshold 2.0', fill: c['chart-bad'], fontSize: 10, position: 'top' }} />
              <ReferenceLine x={2 * Math.SQRT2} stroke={c['chart-2']} strokeDasharray="4 4"
                             label={{ value: 'ideal 2.83', fill: c['chart-2'], fontSize: 10, position: 'top' }} />
              <Bar dataKey="value" barSize={28} radius={[0, 4, 4, 0]}
                   fill={d.secure ? c['chart-good'] : c['chart-bad']} />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(d.correlations).map(([k, v]) => (
              <Stat key={k} label={k.replace('_', ' / ')} value={v.toFixed(3)} />
            ))}
          </div>
        </div>
      </div>
      <Note>
        E91 turns the Bell test into a security check. Eve is simulated as intercept-and-resend:
        measuring the pair collapses it into a product state, and S falls back under 2. You
        verify security by checking physics, not by trusting a vendor.
      </Note>
    </Panel>
  );
}

type Qrng = { n_bits: number; quantum: any; weak_prng: any; quantum_sample: string; prng_sample: string; note: string };

export function QrngPanel() {
  const [bits, setBits] = useState(8192);
  const c = useChartColors();
  const { data: d, loading, error, elapsed } = useApi<Qrng>('/algorithms/qrng', { n_bits: bits });

  if (error) return <Panel title="QRNG"><ErrorBox message={error} /></Panel>;
  if (!d) return <Panel title="QRNG"><Progress topic="qrng" elapsed={elapsed} /></Panel>;

  const chart = [0, 1, 2, 3].map((i) => ({
    pair: ['00', '01', '10', '11'][i],
    Quantum: d.quantum.pair_histogram[i],
    'Weak PRNG': d.weak_prng.pair_histogram[i],
  }));

  const col = (title: string, s: any, sample: string, color: string) => (
    <div className="glass-input rounded-2xl p-4">
      <div className="mb-3 text-xs font-semibold" style={{ color }}>{title}</div>
      <dl className="space-y-1.5 font-mono text-[11px]">
        {[['bias', s.bias.toFixed(5)],
          ['entropy / bit', s.shannon_entropy_per_bit.toFixed(6)],
          ['runs', `${s.runs} (exp ${s.expected_runs.toFixed(0)})`],
          ['χ² on pairs', `${s.chi_square.toFixed(2)} (crit 7.81)`]].map(([k, v]) => (
          <div key={k as string} className="flex justify-between gap-3">
            <dt className="text-faint">{k}</dt>
            <dd style={{ color: 'var(--violet)' }}>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 break-all font-mono text-[9px] leading-relaxed text-faint">{sample}</div>
    </div>
  );

  return (
    <Panel
      title="QRNG — randomness you cannot predict even in principle"
      subtitle="Measuring a qubit in superposition gives an outcome that is not merely hard to guess but undetermined until it happens. Compared here against a deliberately weak software generator."
      badge={<Badge kind="offers">offers · randomness</Badge>}
    >
      <RefreshBar active={loading} />
      <Slider label="bits generated" value={bits} min={1024} max={100000} step={1024}
              onChange={setBits} format={(v) => v.toLocaleString()} />
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {col('Quantum source (simulated)', d.quantum, d.quantum_sample, 'var(--chart-good)')}
        {col('Weak PRNG (linear congruential)', d.weak_prng, d.prng_sample, 'var(--chart-warn)')}
      </div>
      <div className="mt-6">
        <div className="mb-2 text-[10px] uppercase tracking-wider text-faint">Bit-pair distribution</div>
        <ResponsiveContainer width="100%" height={170}>
          <BarChart data={chart} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <XAxis dataKey="pair" stroke={c['chart-axis']} fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke={c['chart-axis']} fontSize={11} tickLine={false} axisLine={false} width={44} />
            <Tooltip contentStyle={tooltipStyle(c)} cursor={{ fill: c['chart-grid'] }} />
            <Legend wrapperStyle={{ fontSize: 11, color: c['ink-dim'] }} iconType="circle" iconSize={8} />
            <Bar dataKey="Quantum" fill={c['chart-1']} radius={[4, 4, 0, 0]} maxBarSize={40} />
            <Bar dataKey="Weak PRNG" fill={c['chart-3']} radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Note kind="warn"><strong>Honest caveat:</strong> {d.note}</Note>
    </Panel>
  );
}

/* ============================ DEFENDS ============================= */
type Kem = {
  available: boolean; error?: string; algorithm: string; fips?: string; family?: string;
  public_key_bytes: number; ciphertext_bytes: number; shared_secret_bytes: number;
  shared_secret_match: boolean; shared_secret_preview: string; ciphertext_preview: string;
  timings_ms: Record<string, number>; comparison: Record<string, number>;
};
type Sig = {
  available: boolean; algorithm: string; fips?: string; family?: string;
  public_key_bytes: number; signature_bytes: number; verified: boolean; tampered: boolean;
  timings_ms: Record<string, number>; comparison: Record<string, number>;
};

const KEMS = ['ML-KEM-512', 'ML-KEM-768', 'ML-KEM-1024'];
const SIGS = ['ML-DSA-44', 'ML-DSA-65', 'ML-DSA-87', 'FN-DSA-512', 'FN-DSA-1024', 'SLH-DSA-fast', 'SLH-DSA-small'];

export function PqcPanel() {
  const [kemAlg, setKemAlg] = useState('ML-KEM-768');
  const [sigAlg, setSigAlg] = useState('ML-DSA-65');
  const [message, setMessage] = useState('Transfer 50000 to account 4417');
  const [tamper, setTamper] = useState(false);
  const [nonce, setNonce] = useState(0);
  const c = useChartColors();

  const k = useApi<Kem>('/algorithms/kem', { algorithm: kemAlg, nonce });
  const g = useApi<Sig>('/algorithms/sign', { algorithm: sigAlg, message, tamper, nonce }, { debounceMs: 400 });

  const err = k.error || g.error;
  if (err) return <Panel title="Post-quantum cryptography"><ErrorBox message={err} /></Panel>;
  if (!k.data || !g.data)
    return <Panel title="Post-quantum cryptography"><Progress topic="pqc" elapsed={Math.max(k.elapsed, g.elapsed)} /></Panel>;

  const kem = k.data, sig = g.data;
  if (!kem.available) {
    return (
      <Panel title="Post-quantum cryptography">
        <Note kind="warn">
          {kem.error} — every other module still works. Install it and restart the API to see
          real ML-KEM, ML-DSA, SLH-DSA and FN-DSA operations.
        </Note>
      </Panel>
    );
  }

  const kemSizes = [
    { name: 'X25519', bytes: kem.comparison.x25519_public_key_bytes, pqc: false },
    { name: 'RSA-2048', bytes: kem.comparison.rsa_2048_public_key_bytes, pqc: false },
    { name: kem.algorithm, bytes: kem.public_key_bytes, pqc: true },
  ];
  const sigSizes = [
    { name: 'Ed25519', bytes: sig.comparison.ed25519_signature_bytes, pqc: false },
    { name: 'RSA-2048', bytes: sig.comparison.rsa_2048_signature_bytes, pqc: false },
    { name: sig.algorithm, bytes: sig.signature_bytes, pqc: true },
  ];

  const sizeChart = (rows: typeof kemSizes, label: string) => (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 44, bottom: 0, left: 56 }}>
        <XAxis type="number" stroke={c['chart-axis']} fontSize={10} tickLine={false} axisLine={false} />
        <YAxis type="category" dataKey="name" stroke={c['chart-axis']} fontSize={10} width={78}
               tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tooltipStyle(c)} cursor={{ fill: c['chart-grid'] }}
                 formatter={(v: number) => [`${v.toLocaleString()} bytes`, label]} />
        <Bar dataKey="bytes" radius={[0, 4, 4, 0]} barSize={16}>
          {rows.map((r) => <Cell key={r.name} fill={r.pqc ? c['chart-good'] : c['chart-inert']} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );

  return (
    <Panel
      title="What actually defends — and it is classical maths"
      subtitle="These are not simulations. Real key encapsulation and real signatures, running on your CPU right now, using the NIST standards published in August 2024."
      badge={<Badge kind="defends">defends · deploy today</Badge>}
    >
      <RefreshBar active={k.loading || g.loading} />
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <KeyRound size={14} style={{ color: 'var(--chart-good)' }} /> Key encapsulation
            </h3>
            <span className="font-mono text-[10px] text-faint">{kem.fips} · {kem.family}</span>
          </div>
          <Chips options={KEMS} value={kemAlg} onChange={setKemAlg} />
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Public key" value={`${kem.public_key_bytes} B`} />
            <Stat label="Ciphertext" value={`${kem.ciphertext_bytes} B`} />
            <Stat label="Shared secret" value={`${kem.shared_secret_bytes} B`} />
            <Stat label="Both sides match" value={kem.shared_secret_match ? 'yes' : 'no'}
                  tone={kem.shared_secret_match ? 'good' : 'bad'} />
          </div>
          <div className="glass-input rounded-2xl p-3 font-mono text-[10px] leading-relaxed">
            <div className="text-faint">shared secret</div>
            <div className="break-all" style={{ color: 'var(--chart-good)' }}>{kem.shared_secret_preview}…</div>
            <div className="mt-2 text-faint">ciphertext</div>
            <div className="break-all" style={{ color: 'var(--violet)' }}>{kem.ciphertext_preview}…</div>
          </div>
          {sizeChart(kemSizes, 'public key')}
          <div className="font-mono text-[10px] text-faint">
            keygen {kem.timings_ms.keygen} ms · encaps {kem.timings_ms.encapsulate} ms · decaps {kem.timings_ms.decapsulate} ms
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold">Digital signature</h3>
            <span className="font-mono text-[10px] text-faint">{sig.fips} · {sig.family}</span>
          </div>
          <Chips options={SIGS} value={sigAlg} onChange={setSigAlg} />
          <input value={message} onChange={(e) => setMessage(e.target.value)}
                 className="glass-input w-full rounded-xl px-4 py-2.5 font-mono text-xs"
                 placeholder="message to sign" aria-label="Message to sign" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Toggle label="Tamper with the message after signing" checked={tamper} onChange={setTamper} />
            <button onClick={() => setNonce((n) => n + 1)}
                    className="glass-input rounded-full px-4 py-2 text-xs hover:border-[var(--line-2)] transition-colors">
              New keys
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Public key" value={`${sig.public_key_bytes} B`} />
            <Stat label="Signature" value={`${sig.signature_bytes.toLocaleString()} B`} />
            <Stat label="Verification" value={sig.verified ? 'VALID' : 'REJECTED'}
                  tone={sig.verified ? 'good' : 'bad'}
                  hint={sig.tampered ? 'message was altered' : undefined} />
            <Stat label="Sign time" value={`${sig.timings_ms.sign} ms`} />
          </div>
          {sizeChart(sigSizes, 'signature')}
        </div>
      </div>

      <Note>
        <strong style={{ color: 'var(--ink)' }}>Two things to notice.</strong> Flip the tamper
        switch — one changed byte and verification fails. Then switch to SLH-DSA and watch the
        signature jump to roughly 50 KB against Ed25519's 64 bytes. That size gap is the real
        migration cost: not CPU time, but handshake and certificate bloat. SLH-DSA earns its
        weight by resting on hash functions rather than lattices, so a break in lattice maths
        would not take it down too.
      </Note>
    </Panel>
  );
}

/* ============================ CATALOGUE =========================== */
export function Catalogue({ data }: { data: any }) {
  if (!data) return null;
  const tone = (id: string) =>
    id === 'breaks' ? 'var(--chart-bad)' : id === 'offers' ? 'var(--violet)' : 'var(--chart-good)';

  return (
    <Panel title="The eight, grouped" subtitle="The grouping is the lesson. Read to the bottom line.">
      <div className="grid gap-4 lg:grid-cols-3">
        {data.groups.map((g: any) => (
          <div key={g.id} className="rounded-2xl border p-5"
               style={{ borderColor: `color-mix(in srgb, ${tone(g.id)} 30%, transparent)`,
                        background: `color-mix(in srgb, ${tone(g.id)} 5%, transparent)` }}>
            <h3 className="text-sm font-semibold" style={{ color: tone(g.id) }}>{g.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-faint">{g.summary}</p>
            <ul className="mt-5 space-y-4">
              {g.items.map((it: any) => (
                <li key={it.name} className="pt-4" style={{ borderTop: '1px solid var(--glass-border)' }}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">{it.name}</span>
                    <span className="font-mono text-[10px] text-faint shrink-0">{it.standard ?? it.year ?? ''}</span>
                  </div>
                  <div className="mt-1.5 text-xs leading-relaxed text-dim">{it.impact}</div>
                  <div className="mt-1 text-[11px] italic text-faint">{it.status}</div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {data.also_coming.map((x: any) => (
          <div key={x.name} className="glass-input rounded-2xl px-4 py-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm">{x.name}</span>
              <span className="font-mono text-[10px] text-faint">{x.standard}</span>
            </div>
            <div className="mt-1 text-xs text-faint">{x.status}</div>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-2xl border px-5 py-4"
           style={{ borderColor: 'color-mix(in srgb, var(--teal) 35%, transparent)',
                    background: 'color-mix(in srgb, var(--teal) 8%, transparent)' }}>
        <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--teal)' }}>The takeaway</div>
        <p className="mt-2 text-sm leading-relaxed text-dim">{data.takeaway}</p>
      </div>
    </Panel>
  );
}
