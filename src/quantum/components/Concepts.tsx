import { useEffect, useRef, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip, ReferenceLine,
} from 'recharts';
import { Play, Pause } from 'lucide-react';
import { useApi } from '../lib/useApi';
import { useChartColors } from '../lib/useChartColors';
import { Panel, Slider, Stat, Note, ErrorBox, Progress, RefreshBar, tooltipStyle } from './Kit';

/* ------------------------------------------------------------------ */
/* Bloch sphere — plain SVG, isometric projection                      */
/* ------------------------------------------------------------------ */
function BlochSphere({ x, y, z, size = 240 }: { x: number; y: number; z: number; size?: number }) {
  const c = useChartColors();
  const r = size / 2 - 26, cx = size / 2, cy = size / 2;
  const proj = (vx: number, vy: number, vz: number) => ({
    px: cx + r * (vx * 0.86 + vy * 0.5),
    py: cy - r * (vz - vx * 0.28 + vy * 0.22),
  });
  const tip = proj(x, y, z), o = proj(0, 0, 0);
  const axes: [ReturnType<typeof proj>, string][] = [
    [proj(1.12, 0, 0), 'x'], [proj(0, 1.12, 0), 'y'], [proj(0, 0, 1.12), 'z'],
  ];

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto"
         role="img" aria-label={`Bloch vector at x ${x.toFixed(2)}, y ${y.toFixed(2)}, z ${z.toFixed(2)}`}>
      <defs>
        <radialGradient id="qsphere" cx="35%" cy="30%">
          <stop offset="0%" stopColor={c['chart-1']} stopOpacity="0.22" />
          <stop offset="100%" stopColor={c['chart-1']} stopOpacity="0.02" />
        </radialGradient>
        <marker id="qarrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L7,3 z" fill={c['chart-1']} />
        </marker>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="url(#qsphere)" stroke={c['glass-border']} strokeWidth="1.5" />
      <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.32} fill="none" stroke={c['chart-grid']} strokeWidth="1" />
      <ellipse cx={cx} cy={cy} rx={r * 0.32} ry={r} fill="none" stroke={c['chart-grid']} strokeWidth="1" />
      {axes.map(([p, label]) => (
        <g key={label}>
          <line x1={o.px} y1={o.py} x2={p.px} y2={p.py} stroke={c['chart-inert']} strokeWidth="1" strokeDasharray="3 3" />
          <text x={p.px} y={p.py - 4} fill={c['chart-axis']} fontSize="10" textAnchor="middle" fontFamily="ui-monospace, monospace">{label}</text>
        </g>
      ))}
      <text x={cx} y={cy - r - 10} fill={c['chart-axis']} fontSize="11" textAnchor="middle" fontFamily="ui-monospace, monospace">|0⟩</text>
      <text x={cx} y={cy + r + 18} fill={c['chart-axis']} fontSize="11" textAnchor="middle" fontFamily="ui-monospace, monospace">|1⟩</text>
      <line x1={o.px} y1={o.py} x2={tip.px} y2={tip.py} stroke={c['chart-1']} strokeWidth="2.5" markerEnd="url(#qarrow)" />
      <circle cx={tip.px} cy={tip.py} r="4" fill={c['chart-2']} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
type SupResp = {
  probabilities: Record<string, number>; counts: Record<string, number>;
  bloch: { x: number; y: number; z: number };
  statevector: { basis: string; re: number; im: number }[]; note: string;
};

export function Superposition() {
  const [theta, setTheta] = useState(Math.PI / 2);
  const [phi, setPhi] = useState(0);
  const [shots, setShots] = useState(2000);
  const c = useChartColors();

  const body = { theta, phi, shots };
  const sup = useApi<SupResp>('/superposition', body);
  const inf = useApi<SupResp>('/interference', body);

  const err = sup.error || inf.error;
  const d = sup.data, i = inf.data;

  if (err) return <Panel title="1 · Superposition"><ErrorBox message={err} /></Panel>;
  if (!d || !i)
    return <Panel title="1 · Superposition"><Progress topic="superposition" elapsed={Math.max(sup.elapsed, inf.elapsed)} /></Panel>;

  const chart = ['0', '1'].map((k, n) => ({
    name: `|${k}⟩`, value: d.counts[k] / shots, slot: n,
  }));

  return (
    <Panel
      title="1 · Superposition"
      subtitle="A qubit is not 'both values at once'. It carries two amplitudes — numbers that can be negative or complex — and only becomes a 0 or a 1 when measured."
    >
      <RefreshBar active={sup.loading || inf.loading} />
      <div className="grid gap-7 lg:grid-cols-[300px_1fr]">
        <div className="space-y-5">
          <Slider label="θ  polar angle" value={theta} min={0} max={Math.PI} step={0.01}
                  onChange={setTheta} format={(v) => `${(v / Math.PI).toFixed(2)}π`} />
          <Slider label="φ  phase" value={phi} min={-Math.PI} max={Math.PI} step={0.01}
                  onChange={setPhi} format={(v) => `${(v / Math.PI).toFixed(2)}π`} />
          <Slider label="shots" value={shots} min={200} max={20000} step={200}
                  onChange={setShots} format={(v) => v.toLocaleString()} />
          <div className="glass-input rounded-2xl p-4 font-mono text-[11px] leading-relaxed">
            <div className="mb-2 text-[10px] uppercase tracking-wider text-faint">Statevector</div>
            {d.statevector.map((s) => (
              <div key={s.basis} style={{ color: 'var(--violet)' }}>
                |{s.basis}⟩&nbsp; {s.re >= 0 ? ' ' : ''}{s.re.toFixed(4)}
                {s.im >= 0 ? ' + ' : ' − '}{Math.abs(s.im).toFixed(4)}i
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-center text-[10px] uppercase tracking-wider text-faint">Bloch sphere</div>
              <BlochSphere {...d.bloch} />
            </div>
            <div>
              <div className="mb-2 text-center text-[10px] uppercase tracking-wider text-faint">
                {shots.toLocaleString()} measurements
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chart} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <XAxis dataKey="name" stroke={c['chart-axis']} fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 1]} stroke={c['chart-axis']} fontSize={11} tickLine={false} axisLine={false} width={38} />
                  <Tooltip contentStyle={tooltipStyle(c)} cursor={{ fill: c['chart-grid'] }}
                           formatter={(v: number) => [v.toFixed(4), 'measured']} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={64}>
                    {chart.map((row) => (
                      <Cell key={row.name} fill={row.slot === 0 ? c['chart-1'] : c['chart-2']} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="P(|0⟩)" value={d.probabilities['0'].toFixed(4)} />
            <Stat label="P(|1⟩)" value={d.probabilities['1'].toFixed(4)} />
            <Stat label="After 2nd Hadamard — P(|0⟩)" value={i.probabilities['0'].toFixed(4)}
                  tone={i.probabilities['0'] > 0.95 ? 'good' : 'default'} />
          </div>
        </div>
      </div>

      <Note>
        <strong style={{ color: 'var(--ink)' }}>Try this:</strong> set θ to 0.50π and φ to 0 — a
        50/50 qubit. Now look at the third box. A second Hadamard sends it back to a{' '}
        <em>certain</em> outcome. Flip a fair coin twice and it stays fair; a qubit does not,
        because amplitudes can cancel. That is interference, and it is the real content of
        superposition.
      </Note>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
type Bell = { counts: Record<string, number>; correlation: number; agreement_rate: number };
type Chsh = {
  S: number; violates_classical_bound: boolean;
  settings: { setting: string; angle_a_deg: number; angle_b_deg: number; correlation: number; theory: number }[];
};

export function Entanglement() {
  const [angleA, setAngleA] = useState(0);
  const [angleB, setAngleB] = useState(0);
  const [shots, setShots] = useState(4000);
  const c = useChartColors();

  const b = useApi<Bell>('/entanglement/bell', { state: 'phi_plus', angle_a: angleA, angle_b: angleB, shots });
  const s = useApi<Chsh>('/entanglement/chsh', { shots });

  const err = b.error || s.error;
  if (err) return <Panel title="2 · Entanglement"><ErrorBox message={err} /></Panel>;
  if (!b.data || !s.data)
    return <Panel title="2 · Entanglement"><Progress topic="entanglement" elapsed={Math.max(b.elapsed, s.elapsed)} /></Panel>;

  const ORDER = ['00', '01', '10', '11'];
  const chart = ORDER.map((k) => ({
    name: `|${k}⟩`, value: (b.data!.counts[k] ?? 0) / shots, same: k === '00' || k === '11',
  }));
  const chsh = s.data;

  return (
    <Panel
      title="2 · Entanglement"
      subtitle="Two qubits in a Bell pair. Each one alone looks like a fair coin. The correlation between them is stronger than any pre-agreed answer sheet could produce — and that is provable, not a matter of opinion."
    >
      <RefreshBar active={b.loading || s.loading} />
      <div className="grid gap-7 lg:grid-cols-[300px_1fr]">
        <div className="space-y-5">
          <Slider label="Alice's angle" value={angleA} min={0} max={Math.PI} step={0.01}
                  onChange={setAngleA} format={(v) => `${((v * 180) / Math.PI).toFixed(0)}°`} />
          <Slider label="Bob's angle" value={angleB} min={0} max={Math.PI} step={0.01}
                  onChange={setAngleB} format={(v) => `${((v * 180) / Math.PI).toFixed(0)}°`} />
          <Slider label="shots" value={shots} min={1000} max={20000} step={500}
                  onChange={setShots} format={(v) => v.toLocaleString()} />
          <Stat label="Agreement rate" value={`${(b.data.agreement_rate * 100).toFixed(1)}%`} />
          <Stat label="Correlation E(a,b)" value={b.data.correlation.toFixed(3)}
                hint={`theory ${Math.cos(angleA - angleB).toFixed(3)}`} />
        </div>

        <div className="space-y-6">
          <div>
            <div className="mb-2 text-[10px] uppercase tracking-wider text-faint">
              Joint outcomes — filled bars are the two qubits agreeing
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chart} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <XAxis dataKey="name" stroke={c['chart-axis']} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis domain={[0, 1]} stroke={c['chart-axis']} fontSize={11} tickLine={false} axisLine={false} width={38} />
                <Tooltip contentStyle={tooltipStyle(c)} cursor={{ fill: c['chart-grid'] }}
                         formatter={(v: number) => [v.toFixed(4), 'probability']} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={72}>
                  {chart.map((row) => (
                    <Cell key={row.name} fill={row.same ? c['chart-1'] : c['chart-inert']} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-input rounded-2xl p-5">
            <div className="mb-4 flex items-baseline justify-between">
              <span className="text-sm font-semibold">Bell test (CHSH)</span>
              <span className="font-mono text-xl"
                    style={{ color: chsh.violates_classical_bound ? 'var(--chart-good)' : 'var(--chart-warn)' }}>
                S = {chsh.S.toFixed(3)}
              </span>
            </div>
            <ResponsiveContainer width="100%" height={96}>
              <BarChart data={[{ name: 'S', value: Math.abs(chsh.S) }]} layout="vertical"
                        margin={{ top: 22, right: 10, bottom: 0, left: 0 }}>
                <XAxis type="number" domain={[0, 3]} stroke={c['chart-axis']} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" hide />
                <ReferenceLine x={2} stroke={c['chart-warn']} strokeDasharray="4 4"
                               label={{ value: 'classical limit 2', fill: c['chart-warn'], fontSize: 10, position: 'top' }} />
                <ReferenceLine x={2 * Math.SQRT2} stroke={c['chart-2']} strokeDasharray="4 4"
                               label={{ value: 'quantum 2.83', fill: c['chart-2'], fontSize: 10, position: 'top' }} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}
                     fill={chsh.violates_classical_bound ? c['chart-good'] : c['chart-bad']} />
              </BarChart>
            </ResponsiveContainer>
            <table className="mt-3 w-full font-mono text-[11px]">
              <caption className="sr-only">CHSH measurement settings, measured correlation against theory</caption>
              <thead className="text-faint">
                <tr>
                  <th scope="col" className="text-left font-normal">setting</th>
                  <th scope="col" className="text-right font-normal">a</th>
                  <th scope="col" className="text-right font-normal">b</th>
                  <th scope="col" className="text-right font-normal">measured</th>
                  <th scope="col" className="text-right font-normal">theory</th>
                </tr>
              </thead>
              <tbody>
                {chsh.settings.map((row) => (
                  <tr key={row.setting} style={{ borderTop: '1px solid var(--glass-border)' }}>
                    <td className="py-1 text-faint">{row.setting}</td>
                    <td className="text-right text-dim">{row.angle_a_deg}°</td>
                    <td className="text-right text-dim">{row.angle_b_deg}°</td>
                    <td className="text-right" style={{ color: 'var(--violet)' }}>{row.correlation.toFixed(3)}</td>
                    <td className="text-right text-faint">{row.theory.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Note>
        <strong style={{ color: 'var(--ink)' }}>Why this matters:</strong> if the two particles
        carried pre-agreed answers, |S| could never exceed 2 — that is a theorem, not a guess.
        Values near 2.83 rule out every such explanation. This exact test is what makes E91 key
        exchange work: an eavesdropper who measures the pairs destroys the correlation and S
        falls back below 2. Shot noise can push the measurement slightly past 2.83.
      </Note>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
type Tun = {
  x: number[]; barrier: number[]; frames: number[][];
  transmission: number; reflection: number;
  classically_allowed: boolean; norm_check: number;
};

export function Tunnelling() {
  const [height, setHeight] = useState(1.0);
  const [width, setWidth] = useState(1.0);
  const [energy, setEnergy] = useState(0.5);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const c = useChartColors();

  const { data, loading, error, elapsed } = useApi<Tun>('/tunnelling', {
    barrier_height: height, barrier_width: width, energy, n_frames: 70,
  }, { debounceMs: 350 });

  useEffect(() => { setFrame(0); }, [data]);
  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (playing && data) {
      timer.current = setInterval(() => setFrame((f) => (f + 1) % data.frames.length), 55);
    }
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [playing, data]);

  if (error) return <Panel title="3 · Quantum tunnelling"><ErrorBox message={error} /></Panel>;
  if (!data) return <Panel title="3 · Quantum tunnelling"><Progress topic="tunnelling" elapsed={elapsed} expected={1.8} /></Panel>;

  const W = 820, H = 290, pad = 22;
  const dens = data.frames[frame] ?? data.frames[0];
  const maxD = Math.max(...data.frames.flat(), 1e-9);
  const maxV = Math.max(...data.barrier, 1e-9);
  const sx = (i: number) => pad + (i / (data.x.length - 1)) * (W - 2 * pad);
  const sy = (v: number) => H - pad - (v / maxD) * (H - 2 * pad);
  const path = dens.map((v, i) => `${i === 0 ? 'M' : 'L'}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(' ');
  const area = `${path} L${sx(dens.length - 1).toFixed(1)},${H - pad} L${sx(0).toFixed(1)},${H - pad} Z`;
  const barrier = data.barrier
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${sx(i).toFixed(1)},${(H - pad - (v / maxV) * (H - 2 * pad) * 0.85).toFixed(1)}`)
    .join(' ');

  return (
    <Panel
      title="3 · Quantum tunnelling"
      subtitle="A wavepacket thrown at a wall it does not have the energy to climb. Part of it appears on the far side anyway. A classical ball never does this."
      badge={
        <button onClick={() => setPlaying(!playing)}
                className="glass-input rounded-full px-4 py-2 text-xs flex items-center gap-2 hover:border-[var(--line-2)] transition-colors">
          {playing ? <Pause size={13} /> : <Play size={13} />}
          {playing ? 'Pause' : 'Play'}
        </button>
      }
    >
      <RefreshBar active={loading} />
      <div className="grid gap-7 lg:grid-cols-[280px_1fr]">
        <div className="space-y-5">
          <Slider label="Particle energy  E" value={energy} min={0.1} max={4} step={0.05} onChange={setEnergy} />
          <Slider label="Barrier height  V" value={height} min={0.1} max={6} step={0.05} onChange={setHeight} />
          <Slider label="Barrier width" value={width} min={0.1} max={4} step={0.05} onChange={setWidth} />
          <Stat label="Transmission" value={`${(data.transmission * 100).toFixed(1)}%`}
                tone={data.transmission > 0.01 ? 'good' : 'default'} />
          <Stat label="Reflection" value={`${(data.reflection * 100).toFixed(1)}%`} />
          <Stat label="Classically possible?"
                value={data.classically_allowed ? 'yes, E > V' : 'no, E < V'}
                tone={data.classically_allowed ? 'default' : 'warn'}
                hint={data.classically_allowed ? undefined : 'anything that gets through, tunnelled'} />
        </div>

        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full glass-input rounded-2xl"
               role="img" aria-label={`Wavepacket probability density; transmission ${(data.transmission * 100).toFixed(0)} percent`}>
            <defs>
              <linearGradient id="qpsi" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c['chart-1']} stopOpacity="0.4" />
                <stop offset="100%" stopColor={c['chart-1']} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={barrier} fill="none" stroke={c['chart-warn']} strokeWidth="2" />
            <path d={area} fill="url(#qpsi)" />
            <path d={path} fill="none" stroke={c['chart-1']} strokeWidth="2" />
            <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke={c['chart-grid']} />
            <text x={pad + 4} y={18} fill={c['chart-axis']} fontSize="11" fontFamily="ui-monospace, monospace">|ψ(x)|²</text>
            <text x={W - pad - 4} y={18} fill={c['chart-warn']} fontSize="11" textAnchor="end" fontFamily="ui-monospace, monospace">barrier</text>
          </svg>
          <input type="range" min={0} max={data.frames.length - 1} value={frame}
                 onChange={(e) => { setPlaying(false); setFrame(parseInt(e.target.value)); }}
                 className="lab-range mt-4" aria-label="Animation frame" />
          <div className="mt-2 text-center font-mono text-[11px] text-faint">
            frame {frame + 1} / {data.frames.length} · norm {data.norm_check.toFixed(4)}
          </div>
        </div>
      </div>

      <Note kind="warn">
        <strong>Honest caveat:</strong> tunnelling is real quantum mechanics and it is why flash
        memory, scanning tunnelling microscopes and quantum annealers work. It has essentially
        nothing to do with cryptography. It is here because it is the most visually convincing of
        the three — not because it feeds Part 2. Set E below V anyway: narrow the barrier and
        transmission climbs steeply, which is why a nanometre of insulation matters in chip design.
      </Note>
    </Panel>
  );
}
