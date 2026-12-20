import { useEffect, useState } from 'react';

const TOKENS = [
  'chart-1', 'chart-2', 'chart-3',
  'chart-good', 'chart-warn', 'chart-bad',
  'chart-grid', 'chart-axis', 'chart-inert', 'chart-surface',
  'ink', 'ink-dim', 'glass-border',
] as const;

export type ChartColors = Record<(typeof TOKENS)[number], string>;

const FALLBACK: ChartColors = {
  'chart-1': '#8b7cf6', 'chart-2': '#13a894', 'chart-3': '#c38a3e',
  'chart-good': '#13a894', 'chart-warn': '#c38a3e', 'chart-bad': '#f87171',
  'chart-grid': 'rgba(255,255,255,0.08)', 'chart-axis': 'rgba(245,246,248,0.45)',
  'chart-inert': 'rgba(255,255,255,0.16)', 'chart-surface': '#0b0d12',
  ink: '#f5f6f8', 'ink-dim': 'rgba(245,246,248,0.62)',
  'glass-border': 'rgba(255,255,255,0.14)',
};

function read(): ChartColors {
  if (typeof window === 'undefined') return FALLBACK;
  const cs = getComputedStyle(document.documentElement);
  const out = {} as ChartColors;
  for (const t of TOKENS) {
    out[t] = cs.getPropertyValue(`--${t}`).trim() || FALLBACK[t];
  }
  return out;
}

/**
 * Recharts needs literal colour values, so the CSS custom properties are read
 * at runtime and re-read whenever the theme attribute flips. Without this the
 * charts would stay dark-themed in light mode.
 */
export function useChartColors(): ChartColors {
  const [colors, setColors] = useState<ChartColors>(FALLBACK);

  useEffect(() => {
    setColors(read());
    const obs = new MutationObserver(() => setColors(read()));
    obs.observe(document.documentElement, {
      attributes: true, attributeFilter: ['data-theme'],
    });
    return () => obs.disconnect();
  }, []);

  return colors;
}
