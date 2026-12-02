import { useState, type ReactNode } from 'react';
import { niceTicks, tick } from '../lib/format';
import { useWidth } from '../lib/useWidth';
import { hbar, scaleLinear } from './geometry';
import { Tooltip } from './Tooltip';

export interface BarDatum {
  key: string;
  label: string;
  value: number;
  /** CSS colour (a role variable); defaults to series 1. */
  color?: string;
  /** Text at the bar tip. */
  valueLabel: string;
  tooltip: ReactNode;
}

interface Props {
  data: BarDatum[];
  ariaLabel: string;
  labelWidth?: number;
  max?: number;
  /** Vertical reference rule, e.g. a typical size. */
  reference?: { value: number; label: string };
  formatTick?: (v: number) => string;
  rowHeight?: number;
}

/** Horizontal bars from a zero baseline: one row per category, value at the tip, hover/focus tooltip. */
export function BarChart({ data, ariaLabel, labelWidth = 104, max, reference, formatTick = tick, rowHeight = 30 }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<{ i: number; x: number; y: number } | null>(null);
  const valueSpace = 84;
  const top = 6;
  const axisBand = 24;
  const height = top + data.length * rowHeight + axisBand;
  const domainMax = Math.max(max ?? 0, ...data.map((d) => d.value), reference?.value ?? 0) || 1;
  const ticks = niceTicks(0, domainMax, width < 480 ? 3 : 5);
  const x = scaleLinear(0, Math.max(domainMax, ticks[ticks.length - 1]), labelWidth, width - valueSpace);
  const barH = Math.min(18, rowHeight - 10);

  return (
    <div ref={ref} className="relative" onPointerLeave={() => setActive(null)}>
      <svg width={width} height={height} role="img" aria-label={ariaLabel} className="block overflow-visible">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={top} y2={height - axisBand} stroke="var(--grid)" strokeWidth={1} />
            <text x={x(t)} y={height - 6} textAnchor="middle" className="fill-ink-2 text-[11px] tabular">
              {formatTick(t)}
            </text>
          </g>
        ))}
        <line x1={x(0)} x2={x(0)} y1={top} y2={height - axisBand} stroke="var(--axis)" strokeWidth={1} />
        {data.map((d, i) => {
          const y = top + i * rowHeight;
          const dim = active && active.i !== i;
          return (
            <g
              key={d.key}
              tabIndex={0}
              role="listitem"
              aria-label={`${d.label}: ${d.valueLabel}`}
              className="outline-none focus-visible:[&>rect:first-child]:fill-[var(--grid)]"
              onPointerMove={(e) => {
                const box = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
                setActive({ i, x: e.clientX - box.left, y: e.clientY - box.top });
              }}
              onFocus={() => setActive({ i, x: x(d.value), y: y + rowHeight / 2 })}
              onBlur={() => setActive(null)}
            >
              <rect x={0} y={y} width={width} height={rowHeight} fill="transparent" rx={4} />
              <text x={labelWidth - 10} y={y + rowHeight / 2} dominantBaseline="middle" textAnchor="end" className="fill-ink text-[12.5px]">
                {d.label}
              </text>
              <path d={hbar(x(0), x(d.value), y + (rowHeight - barH) / 2, barH)} fill={d.color ?? 'var(--series-1)'} opacity={dim ? 0.45 : 1} className="transition-opacity" />
              <text x={x(d.value) + 6} y={y + rowHeight / 2} dominantBaseline="middle" className="fill-ink-2 text-[11.5px] tabular">
                {d.valueLabel}
              </text>
            </g>
          );
        })}
        {reference && (
          <g>
            <line x1={x(reference.value)} x2={x(reference.value)} y1={top - 4} y2={height - axisBand} stroke="var(--ink-2)" strokeWidth={1} />
            <text x={x(reference.value) + 4} y={top + 4} className="fill-ink-2 text-[11px]">
              {reference.label}
            </text>
          </g>
        )}
      </svg>
      {active && data[active.i] && (
        <Tooltip x={active.x} y={active.y} containerWidth={width}>
          {data[active.i].tooltip}
        </Tooltip>
      )}
    </div>
  );
}
