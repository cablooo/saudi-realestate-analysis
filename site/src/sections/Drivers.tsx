import { ChartCard } from '../charts/ChartCard';
import { DivergingColumns } from '../charts/DivergingColumns';
import { Section, StatTile } from '../components/ui';
import { fmtInt, pct } from '../lib/format';
import { report } from '../lib/report';

export function Drivers() {
  const ages = report.age_effect;
  const e = report.model.effects;
  const elasticity = report.elasticity;
  const newVsMid = ages[0].relative / ages[2].relative - 1;

  return (
    <Section
      id="drivers"
      kicker="04 · Drivers"
      title="Buyers pay for square metres and newness, not room count"
      intro={
        <p>
          To compare like with like, each home's price per m² is divided by the median for its city and type, so 0% means "typical for that market". The tiles come from the hedonic regression in the next section, which holds the other features constant.
        </p>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <ChartCard
          title={`New builds list about ${pct(newVsMid, 0, false)} above 6–10-year-old homes`}
          subtitle="Median price per m² relative to the city × type median, by building age."
          legend={[
            { label: 'Above typical', color: 'var(--series-1)' },
            { label: 'Below typical', color: 'var(--diverge-neg)' },
          ]}
          table={{
            columns: ['Age (years)', 'vs typical', 'Homes'],
            rows: ages.map((a) => [a.band, pct(a.relative - 1, 1), fmtInt(a.n)]),
            numeric: [1, 2],
          }}
        >
          <DivergingColumns
            ariaLabel="Price premium or discount by building age"
            xTitle="Building age (years)"
            data={ages.map((a) => ({ key: a.band, value: a.relative - 1, note: `${fmtInt(a.n)} homes` }))}
          />
        </ChartCard>

        <div className="grid content-start gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <StatTile label="10% more floor area" value={pct(1.1 ** e.area_elasticity - 1, 1)} context={`Price elasticity ${e.area_elasticity.toFixed(2)}: extra space comes at a small discount per m².`} />
          <StatTile label="One more bedroom, same size" value={pct(e.per_bedroom, 1)} context="Splitting the same space into more rooms barely moves the price." />
          <StatTile label="Furnished apartment" value={pct(report.furnished_premium, 1)} context={`Per m², like for like (the model says ${pct(e.furnished, 1)}).`} />
          <StatTile label="Each year of building age" value={pct(e.per_year_of_age, 1)} context={`And the market as a whole moved ${pct(e.per_year_market_trend, 1)} a year.`} />
        </div>
      </div>
      <p className="mt-4 text-sm text-ink-2">
        Size elasticity for apartments, fitted per city:{' '}
        {Object.entries(elasticity)
          .map(([c, v]) => `${c} ${v.toFixed(2)}`)
          .join(' · ')}
        . A value below 1 means a 10% larger home costs less than 10% more.
      </p>
    </Section>
  );
}
