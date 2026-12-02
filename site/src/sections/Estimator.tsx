import { Minus, Plus } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { BarChart } from '../charts/BarChart';
import { ChartCard } from '../charts/ChartCard';
import { TipRow } from '../charts/Tooltip';
import { Section, Segmented } from '../components/ui';
import { cx } from '../lib/cx';
import { compact, fmtInt, pct } from '../lib/format';
import { estimatePrice, report, type HomeSpec, type HomeType } from '../lib/report';

const TYPES = report.meta.home_types.map((t) => ({ value: t, label: t }));

function Field({ label, htmlFor, value, children }: { label: string; htmlFor?: string; value?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
          {label}
        </label>
        {value && <span className="text-sm text-ink-2 tabular">{value}</span>}
      </div>
      {children}
    </div>
  );
}

const fresh = (type: HomeType, city: string): HomeSpec => {
  const r = report.model.ranges[type];
  return { city, type, area: r.area_typical, age: 5, bedrooms: r.bedrooms_typical, furnished: false };
};

export function Estimator() {
  const id = useId();
  const [spec, setSpec] = useState<HomeSpec>(() => fresh('Apartment', 'Riyadh'));
  const r = report.model.ranges[spec.type];
  const set = (patch: Partial<HomeSpec>) => setSpec((s) => ({ ...s, ...patch }));
  const price = estimatePrice(spec);
  const err = report.model.median_abs_error;
  const elsewhere = report.meta.cities
    .map((city) => ({ city, price: estimatePrice({ ...spec, city }) }))
    .sort((a, b) => b.price - a.price);

  return (
    <Section
      id="estimator"
      kicker="05 · Model"
      title="Estimate an asking price"
      intro={
        <p>
          A hedonic regression on log price, trained on {fmtInt(report.model.n_train)} homes and tested on {fmtInt(report.model.n_test)} it never saw (R² {report.model.r2.toFixed(2)}). The browser runs the same formula as the Python model, using the exported coefficients, and prices the home as of {report.model.price_date.slice(0, 4)}.
        </p>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <form className="space-y-5 rounded-2xl border border-line bg-surface p-5 sm:p-6" onSubmit={(e) => e.preventDefault()} aria-label="Home details">
          <Field label="City" htmlFor={`${id}-city`}>
            <select id={`${id}-city`} value={spec.city} onChange={(e) => set({ city: e.target.value })} className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink">
              {report.meta.cities.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Property type">
            <Segmented label="Property type" value={spec.type} options={TYPES} onChange={(t) => setSpec(fresh(t, spec.city))} />
          </Field>
          <Field label="Floor area" htmlFor={`${id}-area`} value={`${spec.area} m²`}>
            <input id={`${id}-area`} type="range" min={r.area_min} max={r.area_max} step={5} value={spec.area} onChange={(e) => set({ area: Number(e.target.value) })} className="w-full" />
          </Field>
          <Field label="Building age" htmlFor={`${id}-age`} value={spec.age === 0 ? 'new' : `${spec.age} years`}>
            <input id={`${id}-age`} type="range" min={0} max={r.age_max} step={1} value={spec.age} onChange={(e) => set({ age: Number(e.target.value) })} className="w-full" />
          </Field>
          <Field label="Bedrooms">
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Fewer bedrooms" disabled={spec.bedrooms <= r.bedrooms_min} onClick={() => set({ bedrooms: spec.bedrooms - 1 })} className="grid size-9 place-items-center rounded-lg border border-line text-ink disabled:opacity-35">
                <Minus className="size-4" />
              </button>
              <output className="w-6 text-center text-lg font-semibold text-ink" aria-live="polite">
                {spec.bedrooms}
              </output>
              <button type="button" aria-label="More bedrooms" disabled={spec.bedrooms >= r.bedrooms_max} onClick={() => set({ bedrooms: spec.bedrooms + 1 })} className="grid size-9 place-items-center rounded-lg border border-line text-ink disabled:opacity-35">
                <Plus className="size-4" />
              </button>
            </div>
          </Field>
          <label className={cx('flex items-center gap-2.5 text-sm', spec.type === 'Apartment' ? 'text-ink' : 'text-ink-2')}>
            <input type="checkbox" checked={spec.furnished} disabled={spec.type !== 'Apartment'} onChange={(e) => set({ furnished: e.target.checked })} className="size-4 accent-[var(--series-1)]" />
            Furnished {spec.type !== 'Apartment' && <span className="text-xs">(only apartments are listed furnished)</span>}
          </label>
        </form>

        <div className="min-w-0 space-y-5">
          <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-live="polite">
            <p className="text-sm text-ink-2">
              Typical asking price · {spec.type.toLowerCase()}, {spec.area} m², {spec.city}
            </p>
            <p className="mt-1 text-[52px] font-semibold leading-none tracking-tight text-ink">SAR {compact(price)}</p>
            <p className="mt-3 text-sm text-ink-2">
              SAR {fmtInt(price / spec.area)} per m² · half of similar listings fall within{' '}
              <span className="font-medium text-ink">
                SAR {compact(price * (1 - err))}–{compact(price * (1 + err))}
              </span>{' '}
              (the model's median error is ±{pct(err, 0, false)}).
            </p>
          </div>

          <ChartCard
            title={`The same home costs ${(elsewhere[0].price / elsewhere[elsewhere.length - 1].price).toFixed(1)}× more in ${elsewhere[0].city} than in ${elsewhere[elsewhere.length - 1].city}`}
            subtitle="Model estimate for this exact home in each city: only the location changes."
            legend={[
              { label: spec.city, color: 'var(--series-1)' },
              { label: 'Other cities', color: 'var(--series-muted)' },
            ]}
            table={{
              columns: ['City', 'Estimated price (SAR)', 'vs your city'],
              rows: elsewhere.map((e) => [e.city, fmtInt(e.price), pct(e.price / price - 1)]),
              numeric: [1, 2],
            }}
          >
            <BarChart
              ariaLabel="Estimated price of the same home in each city"
              labelWidth={84}
              formatTick={(v) => compact(v, 1)}
              data={elsewhere.map((e) => ({
                key: e.city,
                label: e.city,
                value: e.price,
                color: e.city === spec.city ? 'var(--series-1)' : 'var(--series-muted)',
                valueLabel: `SAR ${compact(e.price)}`,
                tooltip: (
                  <>
                    <p className="mb-1 font-semibold text-ink">{e.city}</p>
                    <TipRow label="estimated price" value={`SAR ${fmtInt(e.price)}`} />
                    <TipRow label={`vs ${spec.city}`} value={pct(e.price / price - 1)} strong={false} />
                  </>
                ),
              }))}
            />
          </ChartCard>
          <p className="text-xs leading-relaxed text-ink-2">Trained on synthetic listings, so this shows how a hedonic model works. It is not a valuation. Real prices depend on things the data doesn't have: finish, view, street and exact location.</p>
        </div>
      </div>
    </Section>
  );
}
