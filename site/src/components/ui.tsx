import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

export function Section({ id, kicker, title, intro, children }: { id: string; kicker: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="py-14 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">{kicker}</p>
      <h2 id={`${id}-title`} className="mt-2 max-w-3xl text-[28px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]">
        {title}
      </h2>
      {intro && <div className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-2">{intro}</div>}
      <div className="mt-8">{children}</div>
    </section>
  );
}

/** Stat tile: label, value (proportional figures), optional context line. */
export function StatTile({ label, value, context }: { label: string; value: string; context?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-5 py-4">
      <p className="text-[13px] text-ink-2">{label}</p>
      <p className="mt-1 text-[28px] font-semibold leading-tight text-ink">{value}</p>
      {context && <p className="mt-1 text-xs leading-relaxed text-ink-2">{context}</p>}
    </div>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-xl border border-line bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx('rounded-lg px-3 py-1.5 text-sm font-medium transition', value === o.value ? 'bg-ink text-page' : 'text-ink-2 hover:text-ink')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Select({ label, value, options, onChange, id }: { label: string; value: string; options: string[]; onChange: (v: string) => void; id: string }) {
  return (
    <label htmlFor={id} className="inline-flex items-center gap-2 text-sm text-ink-2">
      {label}
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink">
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

/** One row of filters above the content they scope. */
export function FilterRow({ children }: { children: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">{children}</div>;
}
