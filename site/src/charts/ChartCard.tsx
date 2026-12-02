import { BarChart3, Table2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cx } from '../lib/cx';

export interface LegendItem {
  label: string;
  color: string;
  kind?: 'rect' | 'line' | 'dot';
}

export interface TableView {
  columns: string[];
  rows: (string | number)[][];
  /** Columns (by index) that hold numbers: right-aligned, tabular figures. */
  numeric?: number[];
}

export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-2">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          {it.kind === 'line' ? (
            <span className="h-0.5 w-4 rounded-full" style={{ background: it.color }} />
          ) : it.kind === 'dot' ? (
            <span className="size-2.5 rounded-full" style={{ background: it.color }} />
          ) : (
            <span className="size-2.5 rounded-[3px]" style={{ background: it.color }} />
          )}
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/** A chart with its title, legend and a table-view twin (every value reachable without hovering). */
export function ChartCard({ title, subtitle, legend, table, children, footnote, className }: { title: string; subtitle?: ReactNode; legend?: LegendItem[]; table: TableView; children: ReactNode; footnote?: ReactNode; className?: string }) {
  const [showTable, setShowTable] = useState(false);
  return (
    <figure className={cx('min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-6', className)}>
      <div className="flex items-start justify-between gap-4">
        <figcaption>
          <h3 className="text-[17px] font-semibold leading-snug text-ink">{title}</h3>
          {subtitle && <p className="mt-1 text-sm leading-relaxed text-ink-2">{subtitle}</p>}
        </figcaption>
        <button
          type="button"
          onClick={() => setShowTable((s) => !s)}
          aria-pressed={showTable}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-ink-2 transition hover:text-ink"
        >
          {showTable ? <BarChart3 className="size-3.5" /> : <Table2 className="size-3.5" />}
          {showTable ? 'Chart' : 'Table'}
        </button>
      </div>
      {legend && legend.length > 1 && !showTable && (
        <div className="mt-3">
          <Legend items={legend} />
        </div>
      )}
      <div className="mt-4">
        {showTable ? (
          <div className="max-h-[420px] overflow-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-surface-2 text-left text-xs text-ink-2">
                <tr>
                  {table.columns.map((c, i) => (
                    <th key={c} scope="col" className={cx('px-3 py-2 font-medium', table.numeric?.includes(i) && 'text-right')}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, ri) => (
                  <tr key={ri} className="border-t border-line">
                    {r.map((v, i) => (
                      <td key={i} className={cx('px-3 py-1.5', table.numeric?.includes(i) ? 'text-right' : 'text-ink')}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
      {footnote && <p className="mt-3 text-xs leading-relaxed text-ink-2">{footnote}</p>}
    </figure>
  );
}
