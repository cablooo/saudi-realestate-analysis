import { useState, type KeyboardEvent } from 'react';
import { niceTicks } from '../lib/format';
import { useWidth } from '../lib/useWidth';
import { resolveLabels, scaleLinear } from './geometry';
import { TipRow, Tooltip } from './Tooltip';

export interface Series {
  key: string;
  values: number[];
  /** Highlighted series get a colour and an end label; the rest are grey context. */
  color?: string;
  detail?: (i: number) => string;
}

interface Props {
  labels: string[];
  series: Series[];
  baseline?: number;
  format: (v: number) => string;
  ariaLabel: string;
  height?: number;
}

/** Multi-series line chart with a snapping crosshair and one tooltip listing every series. */
export function LineChart({ labels, series, baseline, format, ariaLabel, height = 330 }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [idx, setIdx] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState(0);
  const m = { top: 14, right: 118, bottom: 30, left: 40 };
  const all = series.flatMap((s) => s.values);
  const ticks = niceTicks(Math.min(...all, baseline ?? Infinity) - 2, Math.max(...all) + 2, 5);
  const y = scaleLinear(ticks[0], ticks[ticks.length - 1], height - m.bottom, m.top);
  const x = scaleLinear(0, labels.length - 1, m.left, width - m.right);
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');

  const highlighted = series.filter((s) => s.color);
  const context = series.filter((s) => !s.color);
  const last = labels.length - 1;
  const endYs = resolveLabels(highlighted.map((s) => y(s.values[last])), 16, m.top, height - m.bottom);

  const pick = (clientX: number, box: DOMRect) => {
    const px = clientX - box.left;
    const i = Math.round(((px - m.left) / (width - m.left - m.right)) * last);
    return Math.max(0, Math.min(last, i));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') setIdx((i) => Math.min(last, (i ?? -1) + 1));
    else if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, (i ?? last + 1) - 1));
    else if (e.key === 'Escape') setIdx(null);
    else return;
    e.preventDefault();
  };

  return (
    <div ref={ref} className="relative">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`${ariaLabel}. Use the left and right arrow keys to read values.`}
        tabIndex={0}
        onKeyDown={onKey}
        onFocus={() => setIdx((i) => i ?? last)}
        onBlur={() => setIdx(null)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setIdx(pick(e.clientX, box));
          setPointerY(e.clientY - box.top);
        }}
        onPointerLeave={() => setIdx(null)}
        className="block overflow-visible outline-none"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.left} x2={width - m.right} y1={y(t)} y2={y(t)} stroke="var(--grid)" />
            <text x={m.left - 8} y={y(t)} dominantBaseline="middle" textAnchor="end" className="fill-ink-2 text-[11px] tabular">
              {t}
            </text>
          </g>
        ))}
        {baseline !== undefined && <line x1={m.left} x2={width - m.right} y1={y(baseline)} y2={y(baseline)} stroke="var(--axis)" />}
        {labels.map((l, i) =>
          l.endsWith('Q1') ? (
            <text key={l} x={x(i)} y={height - 8} textAnchor="middle" className="fill-ink-2 text-[11px]">
              {l.slice(0, 4)}
            </text>
          ) : null,
        )}
        {context.map((s) => (
          <path key={s.key} d={path(s.values)} fill="none" stroke="var(--series-muted)" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {highlighted.map((s) => (
          <path key={s.key} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        ))}
        {/* End markers and labels (labels in ink; identity comes from the marker beside them) */}
        {highlighted.map((s, k) => {
          const ly = endYs[k];
          const ty = y(s.values[last]);
          return (
            <g key={s.key}>
              {Math.abs(ly - ty) > 2 && <line x1={x(last) + 6} x2={x(last) + 14} y1={ty} y2={ly} stroke="var(--axis)" />}
              <circle cx={x(last)} cy={ty} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
              <text x={x(last) + 16} y={ly} dominantBaseline="middle" className="fill-ink text-[12px] font-medium">
                {s.key} <tspan className="fill-ink-2 tabular">{format(s.values[last])}</tspan>
              </text>
            </g>
          );
        })}
        {idx !== null && (
          <g>
            <line x1={x(idx)} x2={x(idx)} y1={m.top} y2={height - m.bottom} stroke="var(--ink-2)" strokeWidth={1} />
            {highlighted.map((s) => (
              <circle key={s.key} cx={x(idx)} cy={y(s.values[idx])} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
            ))}
          </g>
        )}
      </svg>
      {idx !== null && (
        <Tooltip x={x(idx)} y={Math.min(pointerY, height - 220)} containerWidth={width}>
          <p className="mb-1 font-semibold text-ink">{labels[idx]}</p>
          {[...series]
            .sort((a, b) => b.values[idx] - a.values[idx])
            .map((s) => (
              <TipRow key={s.key} color={s.color ?? 'var(--series-muted)'} label={s.detail ? `${s.key} · ${s.detail(idx)}` : s.key} value={format(s.values[idx])} strong={!!s.color} />
            ))}
        </Tooltip>
      )}
    </div>
  );
}
