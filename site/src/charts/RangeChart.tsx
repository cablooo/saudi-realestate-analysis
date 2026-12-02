import { useState } from 'react';
import { fmtInt, niceTicks, tick } from '../lib/format';
import type { CityStat } from '../lib/report';
import { useWidth } from '../lib/useWidth';
import { scaleLinear } from './geometry';
import { TipRow, Tooltip } from './Tooltip';

/**
 * Median (dot) and middle-50% range (bar) of price per m², one row per city.
 * Not anchored at zero: it compares positions, so the axis spans the data.
 */
export function RangeChart({ data, unit = 'SAR/m²' }: { data: CityStat[]; unit?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<{ i: number; x: number; y: number } | null>(null);
  const rows = [...data].sort((a, b) => b.median - a.median);
  const labelWidth = 92;
  const valueSpace = 64;
  const rowH = 32;
  const top = 18;
  const axisBand = 24;
  const height = top + rows.length * rowH + axisBand;
  const lo = Math.min(...rows.map((r) => r.q1));
  const hi = Math.max(...rows.map((r) => r.q3));
  const ticks = niceTicks(lo * 0.92, hi * 1.04, width < 480 ? 3 : 5);
  const x = scaleLinear(ticks[0], ticks[ticks.length - 1], labelWidth, width - valueSpace);

  return (
    <div ref={ref} className="relative" onPointerLeave={() => setActive(null)}>
      <svg width={width} height={height} role="img" aria-label={`Median ${unit} by city with the middle 50% range`} className="block overflow-visible">
        <text x={width - valueSpace + 10} y={10} className="fill-ink-2 text-[11px]">
          median
        </text>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={top} y2={height - axisBand} stroke="var(--grid)" />
            <text x={x(t)} y={height - 6} textAnchor="middle" className="fill-ink-2 text-[11px] tabular">
              {tick(t)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const cy = top + i * rowH + rowH / 2;
          const dim = active && active.i !== i;
          return (
            <g
              key={r.city}
              tabIndex={0}
              role="listitem"
              aria-label={`${r.city}: median ${fmtInt(r.median)} ${unit}, middle 50% ${fmtInt(r.q1)} to ${fmtInt(r.q3)}`}
              className="outline-none"
              opacity={dim ? 0.45 : 1}
              onPointerMove={(e) => {
                const box = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                setActive({ i, x: e.clientX - box.left, y: e.clientY - box.top });
              }}
              onFocus={() => setActive({ i, x: x(r.median), y: cy })}
              onBlur={() => setActive(null)}
            >
              <rect x={0} y={cy - rowH / 2} width={width} height={rowH} fill="transparent" />
              <text x={labelWidth - 12} y={cy} dominantBaseline="middle" textAnchor="end" className="fill-ink text-[12.5px]">
                {r.city}
              </text>
              <rect x={x(r.q1)} y={cy - 4} width={Math.max(2, x(r.q3) - x(r.q1))} height={8} rx={4} fill="var(--range)" />
              <circle cx={x(r.median)} cy={cy} r={5.5} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
              <text x={width - valueSpace + 10} y={cy} dominantBaseline="middle" className="fill-ink text-[12px] font-medium tabular">
                {fmtInt(r.median)}
              </text>
            </g>
          );
        })}
      </svg>
      {active && rows[active.i] && (
        <Tooltip x={active.x} y={active.y} containerWidth={width}>
          <p className="mb-1 font-semibold text-ink">{rows[active.i].city}</p>
          <TipRow label={`median ${unit}`} value={fmtInt(rows[active.i].median)} />
          <TipRow label="middle 50%" value={`${fmtInt(rows[active.i].q1)}–${fmtInt(rows[active.i].q3)}`} strong={false} />
          <TipRow label="listings" value={fmtInt(rows[active.i].n)} strong={false} />
        </Tooltip>
      )}
    </div>
  );
}
