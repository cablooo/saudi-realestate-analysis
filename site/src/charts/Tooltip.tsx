import type { ReactNode } from 'react';

/** Positioned inside a chart's relative wrapper; flips to the left near the right edge. */
export function Tooltip({ x, y, containerWidth, children }: { x: number; y: number; containerWidth: number; children: ReactNode }) {
  const flip = x > containerWidth - 230;
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 min-w-36 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lg"
      style={{ left: flip ? undefined : x + 14, right: flip ? containerWidth - x + 14 : undefined, top: Math.max(0, y - 12) }}
    >
      {children}
    </div>
  );
}

/** Tooltip row: value first (strong), label after; keyed with a short line in the series colour. */
export function TipRow({ color, label, value, strong = true }: { color?: string; label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      {color && <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: color }} />}
      <span className={strong ? 'font-semibold text-ink tabular' : 'text-ink tabular'}>{value}</span>
      <span className="text-ink-2">{label}</span>
    </div>
  );
}
