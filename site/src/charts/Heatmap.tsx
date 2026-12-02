import { useState } from 'react';
import { fmtInt } from '../lib/format';
import { useTheme } from '../lib/theme';
import { useWidth } from '../lib/useWidth';
import { inkOn, ramp } from './geometry';
import { TipRow, Tooltip } from './Tooltip';

// Single-hue sequential ramp (blue). Light mode: pale = low. Dark mode: its own steps, dim = low.
const LIGHT = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
const DARK = ['#123766', '#0f4a96', '#1757ac', '#2370cd', '#338ced', '#6aabf1', '#9dc8f7'];

interface Props {
  rows: string[];
  cols: string[];
  values: (number | null)[][];
  counts: number[][];
}

/** City x type matrix of median price per m², with in-cell labels and a scale legend. */
export function Heatmap({ rows, cols, values, counts }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const { dark } = useTheme();
  const [active, setActive] = useState<{ r: number; c: number } | null>(null);
  const stops = dark ? DARK : LIGHT;
  const flat = values.flat().filter((v): v is number => v !== null);
  const lo = Math.min(...flat);
  const hi = Math.max(...flat);
  const labelWidth = 86;
  const headH = 26;
  const gap = 2;
  const cellW = (width - labelWidth) / cols.length;
  const cellH = 34;
  const height = headH + rows.length * cellH;
  const color = (v: number) => ramp(stops, (v - lo) / (hi - lo));

  return (
    <div ref={ref} className="relative" onPointerLeave={() => setActive(null)}>
      <svg width={width} height={height} role="img" aria-label="Median price per square metre by city and property type" className="block">
        {cols.map((c, j) => (
          <text key={c} x={labelWidth + j * cellW + cellW / 2} y={16} textAnchor="middle" className="fill-ink-2 text-[11.5px]">
            {c}
          </text>
        ))}
        {rows.map((r, i) => (
          <g key={r}>
            <text x={labelWidth - 10} y={headH + i * cellH + cellH / 2} dominantBaseline="middle" textAnchor="end" className="fill-ink text-[12.5px]">
              {r}
            </text>
            {cols.map((c, j) => {
              const v = values[i][j];
              if (v === null) return null;
              const fill = color(v);
              const isActive = active?.r === i && active?.c === j;
              const fits = cellW > 46;
              return (
                <g
                  key={c}
                  tabIndex={0}
                  aria-label={`${r}, ${c}: ${fmtInt(v)} SAR per square metre from ${counts[i][j]} listings`}
                  className="outline-none"
                  onPointerEnter={() => setActive({ r: i, c: j })}
                  onFocus={() => setActive({ r: i, c: j })}
                  onBlur={() => setActive(null)}
                >
                  <rect
                    x={labelWidth + j * cellW + gap / 2}
                    y={headH + i * cellH + gap / 2}
                    width={cellW - gap}
                    height={cellH - gap}
                    rx={4}
                    fill={fill}
                    stroke={isActive ? 'var(--ink)' : 'none'}
                    strokeWidth={1.5}
                  />
                  {fits && (
                    <text x={labelWidth + j * cellW + cellW / 2} y={headH + i * cellH + cellH / 2} dominantBaseline="middle" textAnchor="middle" fill={inkOn(fill)} className="text-[11.5px] tabular">
                      {fmtInt(v)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <div className="mt-3 flex items-center gap-3 text-[11px] text-ink-2">
        <span className="tabular">{fmtInt(lo)}</span>
        <span className="h-2 w-40 rounded-full" style={{ background: `linear-gradient(90deg, ${stops.join(',')})` }} />
        <span className="tabular">{fmtInt(hi)} SAR/m²</span>
      </div>
      {active && values[active.r][active.c] !== null && (
        <Tooltip x={labelWidth + active.c * cellW + cellW / 2} y={headH + active.r * cellH + cellH} containerWidth={width}>
          <p className="mb-1 font-semibold text-ink">
            {rows[active.r]} · {cols[active.c]}
          </p>
          <TipRow label="median SAR/m²" value={fmtInt(values[active.r][active.c]!)} />
          <TipRow label="listings" value={fmtInt(counts[active.r][active.c])} strong={false} />
        </Tooltip>
      )}
    </div>
  );
}
