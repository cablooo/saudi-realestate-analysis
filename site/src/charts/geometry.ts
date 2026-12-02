/** Scales and mark shapes shared by the SVG charts. */

export const scaleLinear = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);

/**
 * Horizontal bar growing from `x0` to `x1` (either direction): 4px rounded data-end,
 * square at the baseline.
 */
export function hbar(x0: number, x1: number, y: number, h: number, r = 4): string {
  const w = Math.abs(x1 - x0);
  if (w < 0.5) return '';
  const rr = Math.min(r, w, h / 2);
  const dir = x1 >= x0 ? 1 : -1;
  const xe = x1 - dir * rr;
  const sweep = dir === 1 ? 1 : 0;
  return `M${x0},${y} H${xe} A${rr},${rr} 0 0 ${sweep} ${x1},${y + rr} V${y + h - rr} A${rr},${rr} 0 0 ${sweep} ${xe},${y + h} H${x0} Z`;
}

/** Vertical column from baseline `y0` to `y1` (up or down), rounded at the data-end only. */
export function vbar(x: number, w: number, y0: number, y1: number, r = 4): string {
  const h = Math.abs(y1 - y0);
  if (h < 0.5) return '';
  const rr = Math.min(r, h, w / 2);
  if (y1 < y0) {
    // grows upward
    return `M${x},${y0} V${y1 + rr} A${rr},${rr} 0 0 1 ${x + rr},${y1} H${x + w - rr} A${rr},${rr} 0 0 1 ${x + w},${y1 + rr} V${y0} Z`;
  }
  return `M${x},${y0} V${y1 - rr} A${rr},${rr} 0 0 0 ${x + rr},${y1} H${x + w - rr} A${rr},${rr} 0 0 0 ${x + w},${y1 - rr} V${y0} Z`;
}

/** Spread end-labels so they don't overlap; returns label y per input (same order). */
export function resolveLabels(ys: number[], minGap = 15, lo = 0, hi = Infinity): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < order.length; k++) {
    if (order[k].y - order[k - 1].y < minGap) order[k].y = order[k - 1].y + minGap;
  }
  const overflow = order.length ? order[order.length - 1].y - hi : 0;
  if (overflow > 0) order.forEach((o) => (o.y -= overflow));
  order.forEach((o) => (o.y = Math.max(lo, o.y)));
  const out = new Array<number>(ys.length);
  order.forEach((o) => (out[o.i] = o.y));
  return out;
}

/** Interpolate along a list of hex colour stops (t in 0..1). */
export function ramp(stops: string[], t: number): string {
  const c = Math.min(1, Math.max(0, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(c));
  const f = c - i;
  const a = hexToRgb(stops[i]);
  const b = hexToRgb(stops[i + 1]);
  const mix = a.map((v, k) => Math.round(v + (b[k] - v) * f));
  return `#${mix.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** White or near-black text for a label placed inside a fill. */
export function inkOn(hex: string): string {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.36 ? '#0b0b0b' : '#ffffff';
}
