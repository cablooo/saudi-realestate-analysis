import { FlaskConical } from 'lucide-react';
import { StatTile } from '../components/ui';
import { fmtInt, pct } from '../lib/format';
import { report } from '../lib/report';

const ANCHORS = ['cities', 'trends', 'cities', 'budget', 'drivers', 'drivers', 'estimator'];

export function Overview() {
  const { cleaning: c, headline: h, model: m } = report;
  return (
    <section id="overview" aria-labelledby="overview-title" className="pb-6 pt-12 sm:pt-16">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Saudi residential property · 2022–2024</p>
      <h1 id="overview-title" className="mt-3 max-w-4xl text-[38px] font-semibold leading-[1.08] tracking-tight text-ink sm:text-[52px]">
        What a square metre costs across Saudi Arabia
      </h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-2">
        An analysis of {fmtInt(c.raw_rows)} property listings in nine cities: cleaned, explored and modelled in Python, then published here so you can explore the numbers yourself.
      </p>
      <div className="mt-5 flex max-w-3xl items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-ink-2">
        <FlaskConical className="mt-0.5 size-4 shrink-0 text-brand" />
        <p>
          <strong className="font-semibold text-ink">The data is synthetic.</strong> It was generated to match the rough price levels and trends in public 2022–2024 market summaries, with the duplicates, misspellings and typos of a real scrape built in. Use it to judge the
          method, not to price a home.
        </p>
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Listings analysed" value={fmtInt(c.clean_rows)} context={`${fmtInt(c.homes)} homes and ${fmtInt(c.land)} land plots, after cleaning`} />
        <StatTile label="Riyadh, median per m²" value={`SAR ${fmtInt(h.riyadh_median)}`} context={`${(h.riyadh_median / h.cheapest_median).toFixed(1)}× ${h.cheapest_city}, the cheapest city`} />
        <StatTile label="Riyadh price change, 2022→24" value={pct(h.riyadh_growth)} context={`Other cities: median ${pct(h.others_growth_median)}`} />
        <StatTile label="Price model accuracy" value={`R² ${m.r2.toFixed(2)}`} context={`Median error ${pct(m.median_abs_error, 0, false)} on ${fmtInt(m.n_test)} held-out homes`} />
      </div>

      <div className="mt-12">
        <h2 className="text-lg font-semibold text-ink">Key findings</h2>
        <ol className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-2">
          {report.insights.map((text, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-surface text-xs font-semibold text-ink tabular">{i + 1}</span>
              <p className="text-[15px] leading-relaxed text-ink">
                {text}{' '}
                <a href={`#${ANCHORS[i]}`} className="whitespace-nowrap text-sm text-ink-2 underline decoration-line underline-offset-4 hover:text-ink">
                  See chart
                </a>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
