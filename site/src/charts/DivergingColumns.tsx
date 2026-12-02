import { useState } from 'react';
import { niceTicks, pct } from '../lib/format';
import { useWidth } from '../lib/useWidth';
import { scaleLinear, vbar } from './geometry';
import { TipRow, Tooltip } from './Tooltip';

export interface ColumnDatum {
  key: string;
  value: number; // signed share, e.g. 0.11 = +11%
  note: string;
}

/** Columns above / below a zero line (premium vs discount), value on each cap. */
export function DivergingColumns({ data, ariaLabel, xTitle }: { data: ColumnDatum[]; ariaLabel: string; xTitle: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const m = { top: 22, right: 8, bottom: 44, left: 44 };
  const height = 280;
  const vals = data.map((d) => d.value);
  const ticks = niceTicks(Math.min(0, ...vals) - 0.02, Math.max(0, ...vals) + 0.02, 4);
  const y = scaleLinear(ticks[0], ticks[ticks.length - 1], height - m.bottom, m.top);
  const band = (width - m.left - m.right) / data.length;
  const colW = Math.min(24, band * 0.5);

  return (
    <div ref={ref} className="relative" onPointerLeave={() => setActive(null)}>
      <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block overflow-visible">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.left} x2={width - m.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'} />
            <text x={m.left - 8} y={y(t)} dominantBaseline="middle" textAnchor="end" className="fill-ink-2 text-[11px] tabular">
              {pct(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = m.left + band * i + band / 2;
          const up = d.value >= 0;
          return (
            <g
              key={d.key}
              tabIndex={0}
              aria-label={`${d.key}: ${pct(d.value)} vs typical`}
              className="outline-none"
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              <rect x={cx - band / 2} y={m.top} width={band} height={height - m.top - m.bottom} fill="transparent" />
              <path d={vbar(cx - colW / 2, colW, y(0), y(d.value))} fill={up ? 'var(--series-1)' : 'var(--diverge-neg)'} opacity={active !== null && active !== i ? 0.45 : 1} />
              <text x={cx} y={up ? y(d.value) - 7 : y(d.value) + 15} textAnchor="middle" className="fill-ink text-[11.5px] font-medium tabular">
                {pct(d.value)}
              </text>
              <text x={cx} y={height - m.bottom + 18} textAnchor="middle" className="fill-ink-2 text-[11.5px]">
                {d.key}
              </text>
            </g>
          );
        })}
        <text x={(m.left + width - m.right) / 2} y={height - 6} textAnchor="middle" className="fill-ink-2 text-[11px]">
          {xTitle}
        </text>
      </svg>
      {active !== null && (
        <Tooltip x={m.left + band * active + band / 2} y={y(Math.max(0, data[active].value))} containerWidth={width}>
          <p className="mb-1 font-semibold text-ink">{data[active].key} years</p>
          <TipRow label="vs typical price per m²" value={pct(data[active].value, 1)} />
          <TipRow label="" value={data[active].note} strong={false} />
        </Tooltip>
      )}
    </div>
  );
}
