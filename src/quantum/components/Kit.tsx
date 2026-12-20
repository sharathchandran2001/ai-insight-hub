import { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { tipsFor } from '../lib/tips';
import { useEffect, useState } from 'react';

export function Panel({
  title, subtitle, badge, children, delay = 0,
}: {
  title: string; subtitle?: string; badge?: ReactNode;
  children: ReactNode; delay?: number;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.23, 1, 0.32, 1] }}
      className="glass rounded-[2rem] p-7 sm:p-9 relative overflow-hidden"
    >
      <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          {subtitle && <p className="mt-2 text-sm leading-relaxed text-dim">{subtitle}</p>}
        </div>
        {badge}
      </header>
      {children}
    </motion.section>
  );
}

export function Badge({ kind, children }: { kind: 'breaks' | 'offers' | 'defends'; children: ReactNode }) {
  const style = {
    breaks: { color: 'var(--chart-bad)', background: 'color-mix(in srgb, var(--chart-bad) 12%, transparent)', borderColor: 'color-mix(in srgb, var(--chart-bad) 35%, transparent)' },
    offers: { color: 'var(--violet)', background: 'var(--violet-soft)', borderColor: 'color-mix(in srgb, var(--violet) 35%, transparent)' },
    defends: { color: 'var(--chart-good)', background: 'color-mix(in srgb, var(--chart-good) 12%, transparent)', borderColor: 'color-mix(in srgb, var(--chart-good) 35%, transparent)' },
  }[kind];
  return (
    <span className="rounded-full border px-3.5 py-1.5 text-[11px] font-medium whitespace-nowrap" style={style}>
      {children}
    </span>
  );
}

export function Slider({
  label, value, min, max, step, onChange, format,
}: {
  label: string; value: number; min: number; max: number; step: number;
  onChange: (v: number) => void; format?: (v: number) => string;
}) {
  return (
    <label className="block">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-xs text-dim">{label}</span>
        <span className="font-mono text-xs" style={{ color: 'var(--violet)' }}>
          {format ? format(value) : value}
        </span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="lab-range"
        aria-label={label}
      />
    </label>
  );
}

export function Stat({
  label, value, hint, tone = 'default',
}: {
  label: string; value: ReactNode; hint?: string;
  tone?: 'default' | 'good' | 'bad' | 'warn';
}) {
  const color = {
    default: 'var(--ink)', good: 'var(--chart-good)',
    bad: 'var(--chart-bad)', warn: 'var(--chart-warn)',
  }[tone];
  return (
    <div className="glass-input rounded-2xl px-4 py-3">
      <div className="text-[10px] uppercase tracking-wider text-faint">{label}</div>
      <div className="mt-1 font-mono text-lg" style={{ color }}>{value}</div>
      {hint && <div className="mt-1 text-[11px] text-faint leading-snug">{hint}</div>}
    </div>
  );
}

export function Chips({
  options, value, onChange,
}: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = o === value;
        return (
          <button
            key={o} onClick={() => onChange(o)}
            className="rounded-full border px-3.5 py-1.5 font-mono text-[11px] transition-colors"
            style={on
              ? { borderColor: 'var(--violet)', background: 'var(--violet-soft)', color: 'var(--violet)' }
              : { borderColor: 'var(--glass-border)', background: 'var(--fill-1)', color: 'var(--ink-dim)' }}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({
  label, checked, onChange,
}: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex items-center gap-3 text-xs text-dim hover:text-[var(--ink)] transition-colors"
      role="switch" aria-checked={checked}
    >
      <span
        className="relative h-5 w-9 rounded-full transition-colors shrink-0"
        style={{ background: checked ? 'var(--chart-bad)' : 'var(--fill-2)' }}
      >
        <span
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all"
          style={{ left: checked ? 18 : 2 }}
        />
      </span>
      {label}
    </button>
  );
}

export function Note({ children, kind = 'info' }: { children: ReactNode; kind?: 'info' | 'warn' }) {
  const style = kind === 'warn'
    ? { borderColor: 'color-mix(in srgb, var(--chart-warn) 35%, transparent)',
        background: 'color-mix(in srgb, var(--chart-warn) 8%, transparent)' }
    : { borderColor: 'var(--glass-border)', background: 'var(--fill-1)' };
  return (
    <div className="mt-7 rounded-2xl border px-5 py-4 text-sm leading-relaxed text-dim" style={style}>
      {kind === 'warn' && (
        <AlertTriangle size={14} className="inline-block mr-2 -mt-0.5" style={{ color: 'var(--chart-warn)' }} />
      )}
      {children}
    </div>
  );
}

/** Loading view: honest asymptotic bar plus a rotating, topic-specific tip. */
export function Progress({ topic, elapsed, expected = 1.2 }: {
  topic: string; elapsed: number; expected?: number;
}) {
  const tips = tipsFor(topic);
  const [idx, setIdx] = useState(0);   // deterministic first render

  useEffect(() => {
    setIdx(Math.floor(Math.random() * tips.length));
    const t = setInterval(() => setIdx((i) => (i + 1) % tips.length), 3200);
    return () => clearInterval(t);
  }, [tips.length]);

  const pct = Math.min(94, (1 - Math.exp(-elapsed / (expected * 0.6))) * 94);
  const cold = elapsed > 2.5;

  return (
    <div className="py-10">
      <div className="mx-auto max-w-xl">
        <div className="mb-3 flex items-baseline justify-between text-xs">
          <span className="text-faint">
            {cold ? 'Waking the server — first request starts a Python process' : 'Running simulation'}
          </span>
          <span className="font-mono" style={{ color: 'var(--violet)' }}>{elapsed.toFixed(1)}s</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--fill-2)' }}>
          <div
            className="h-full rounded-full transition-[width] duration-200 ease-out"
            style={{ width: `${pct}%`, background: 'linear-gradient(90deg, var(--violet), var(--teal))' }}
          />
        </div>
        <div key={idx} className="lab-fade mt-6 glass-input rounded-2xl px-5 py-4">
          <div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--teal)' }}>
            While you wait
          </div>
          <p className="mt-2 text-sm leading-relaxed text-dim">{tips[idx]}</p>
        </div>
        {cold && (
          <p className="mt-3 text-center text-[11px] text-faint">
            Serverless functions sleep when idle. Later requests are instant.
          </p>
        )}
      </div>
    </div>
  );
}

export function RefreshBar({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="absolute inset-x-0 top-0 h-[2px] overflow-hidden pointer-events-none">
      <div
        className="h-full w-1/3"
        style={{
          background: 'linear-gradient(90deg, transparent, var(--violet), transparent)',
          animation: 'lab-slide 1.1s ease-in-out infinite',
        }}
      />
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div
      className="rounded-2xl border px-5 py-4 text-sm"
      style={{
        borderColor: 'color-mix(in srgb, var(--chart-bad) 35%, transparent)',
        background: 'color-mix(in srgb, var(--chart-bad) 8%, transparent)',
        color: 'var(--chart-bad)',
      }}
    >
      <strong className="font-semibold">Simulation API not reachable.</strong> {message}
      <div className="mt-2 text-dim">
        Running locally? Start the Python side:{' '}
        <code className="font-mono" style={{ color: 'var(--violet)' }}>npm run dev:api</code>
      </div>
    </div>
  );
}

export function Spinner() {
  return <Loader2 className="animate-spin opacity-50" size={20} />;
}

/** Shared recharts tooltip, themed from the CSS variables. */
export function tooltipStyle(c: { 'chart-surface': string; 'glass-border': string; ink: string }) {
  return {
    background: c['chart-surface'],
    border: `1px solid ${c['glass-border']}`,
    borderRadius: 12,
    color: c.ink,
    fontSize: 12,
    boxShadow: '0 12px 32px -12px rgba(0,0,0,0.5)',
  };
}
