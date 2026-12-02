const int = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export const fmtInt = (v: number) => int.format(Math.round(v));

/** SAR 4,819 */
export const sar = (v: number) => `SAR ${fmtInt(v)}`;

/** 1.23M / 850K / 4,500 — compact money for axes and big figures. */
export function compact(v: number, digits = 2): string {
  const a = Math.abs(v);
  if (a >= 1e6) return `${(v / 1e6).toFixed(a >= 1e7 ? 1 : digits).replace(/\.?0+$/, '')}M`;
  if (a >= 1e4) return `${Math.round(v / 1e3)}K`;
  return fmtInt(v);
}

/** +16% / −8.5% with a real minus sign (a value that rounds to zero gets no sign). */
export function pct(v: number, digits = 0, signed = true): string {
  const s = (Math.abs(v) * 100).toFixed(digits);
  if (!signed || Number(s) === 0) return `${s}%`;
  return `${v > 0 ? '+' : '−'}${s}%`;
}

/** Clean axis ticks: round numbers whose range covers [min, max]. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? 10 * mag;
  const start = Math.floor(min / step + 1e-9) * step;
  const ticks: number[] = [];
  for (let v = start; ; v += step) {
    ticks.push(Number(v.toPrecision(12)));
    if (v >= max - step * 1e-9) break;
  }
  return ticks;
}

/** Axis tick label: full under 10,000, compact above. */
export const tick = (v: number) => (Math.abs(v) >= 10_000 ? compact(v, 1) : fmtInt(v));
