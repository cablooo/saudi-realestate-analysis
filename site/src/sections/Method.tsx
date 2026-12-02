import { ArrowUpRight, BookOpen, CodeXml, Download } from 'lucide-react';
import { Section } from '../components/ui';
import { fmtInt, pct } from '../lib/format';
import { report } from '../lib/report';

const REPO = 'https://github.com/cablooo/saudi-realestate-analysis';

export function Method() {
  const c = report.cleaning;
  const m = report.model;
  const steps = [
    { n: fmtInt(c.raw_rows), label: 'raw listings', detail: 'Generated with a fixed seed, mess included.' },
    { n: `−${c.duplicates_removed}`, label: 'exact duplicates', detail: 'The same listing re-posted. listing_id is unique afterwards.' },
    { n: `${c.city_spellings} → ${c.cities}`, label: 'city spellings', detail: 'Trimmed, title-cased and mapped with an alias table.' },
    { n: fmtInt(c.bathrooms_imputed + c.age_imputed), label: 'values imputed', detail: `${c.bathrooms_imputed} bathroom counts (from bedrooms) and ${c.age_imputed} ages (type median), homes only; land keeps none. ${c.districts_unknown} districts set to "Unknown".` },
    { n: `−${c.outliers_removed}`, label: 'outliers', detail: 'More than 3 × IQR from the quartiles of log price per m², within each type, or an area under 40 m².' },
    { n: fmtInt(c.clean_rows), label: 'listings analysed', detail: `${fmtInt(c.homes)} homes and ${fmtInt(c.land)} land plots.` },
  ];

  return (
    <Section
      id="method"
      kicker="06 · Method"
      title="How the data was cleaned and modelled"
      intro={<p>Every number on this page comes from tested Python functions (pandas and scikit-learn), exported to one JSON file at build time. The notebook walks through the same steps with code and static charts.</p>}
    >
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.label} className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs text-ink-2 tabular">Step {i + 1}</p>
            <p className="mt-1 text-2xl font-semibold text-ink">{s.n}</p>
            <p className="text-sm font-medium text-ink">{s.label}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{s.detail}</p>
          </li>
        ))}
      </ol>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h3 className="font-semibold text-ink">Spellings folded into each city</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {Object.entries(c.spellings).map(([city, variants]) => (
              <li key={city} className="flex flex-wrap items-center gap-1.5">
                <span className="w-20 font-medium text-ink">{city}</span>
                {variants.map((v) => (
                  <code key={v} className="rounded bg-surface-2 px-1.5 py-0.5 text-xs text-ink-2">
                    “{v}”
                  </code>
                ))}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h3 className="font-semibold text-ink">Examples of removed outliers</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-ink-2">
                <tr>
                  <th className="pb-2 font-medium">Listing</th>
                  <th className="pb-2 text-right font-medium">Area</th>
                  <th className="pb-2 text-right font-medium">Price (SAR)</th>
                  <th className="pb-2 text-right font-medium">SAR/m²</th>
                </tr>
              </thead>
              <tbody>
                {c.outlier_examples.map((o, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="py-1.5 text-ink">
                      {o.type}, {o.city}
                    </td>
                    <td className="py-1.5 text-right text-ink">{o.area_sqm} m²</td>
                    <td className="py-1.5 text-right text-ink">{fmtInt(o.price_sar)}</td>
                    <td className="py-1.5 text-right font-medium text-ink">{fmtInt(o.price_per_sqm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-ink-2">Prices with an extra zero, and areas typed into the wrong field.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h3 className="font-semibold text-ink">The price model</h3>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-ink-2">Target</dt>
            <dd className="text-ink">log(asking price), so coefficients read as % effects</dd>
            <dt className="text-ink-2">Features</dt>
            <dd className="text-ink">log area, age, bedrooms, furnished, time trend, city, property type</dd>
            <dt className="text-ink-2">Baseline</dt>
            <dd className="text-ink">
              {m.baseline_type} in {m.baseline_city}
            </dd>
            <dt className="text-ink-2">Validation</dt>
            <dd className="text-ink">
              80/20 split: R² {m.r2.toFixed(3)}, median error {pct(m.median_abs_error, 1, false)}
            </dd>
          </dl>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h3 className="font-semibold text-ink">Caveats</h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
            <li>The data is synthetic, and it models asking prices, not completed sales.</li>
            <li>Quarterly medians depend on the mix of listings. A production index would use a hedonic or repeat-sales method.</li>
            <li>Read districts and types with few listings with care; tooltips and tables show the counts.</li>
          </ul>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <a href="./notebook.html" className="flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-page transition hover:opacity-90">
          <BookOpen className="size-4" /> Read the notebook
        </a>
        <a href={REPO} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-ink-2">
          <CodeXml className="size-4" /> Source code <ArrowUpRight className="size-3.5 text-ink-2" />
        </a>
        <a href={`${REPO}/blob/main/data/saudi_property_listings.csv`} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-ink-2">
          <Download className="size-4" /> Dataset (CSV) <ArrowUpRight className="size-3.5 text-ink-2" />
        </a>
      </div>
    </Section>
  );
}
