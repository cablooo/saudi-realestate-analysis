import { BarChart } from '../charts/BarChart';
import { ChartCard } from '../charts/ChartCard';
import { LineChart } from '../charts/LineChart';
import { TipRow } from '../charts/Tooltip';
import { Section } from '../components/ui';
import { fmtInt, pct } from '../lib/format';
import { report } from '../lib/report';

// Fixed identity per city (never by rank): the three largest markets get the first three slots.
const CITY_COLOR: Record<string, string> = { Riyadh: 'var(--series-1)', Jeddah: 'var(--series-2)', Dammam: 'var(--series-3)' };

export function Trends() {
  const { quarters, index, median } = report.trend;
  const cities = Object.keys(index).sort((a, b) => index[b][index[b].length - 1] - index[a][index[a].length - 1]);
  const growth = report.growth;
  const riyadh = growth.find((g) => g.city === 'Riyadh')!;

  return (
    <Section
      id="trends"
      kicker="02 · Time"
      title="Riyadh has pulled away from the rest of the market"
      intro={
        <p>
          Each city's median home price per m², by quarter, indexed so that 2022 Q1 = 100. Indexing puts a SAR 5,000/m² market and a SAR 2,000/m² market on one axis and compares their growth directly. A two-quarter rolling average smooths the noise between quarters.
        </p>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        <ChartCard
          title="Price index, homes (2022 Q1 = 100)"
          subtitle="Hover or use the arrow keys to read every city in a quarter."
          legend={[
            { label: 'Riyadh', color: 'var(--series-1)', kind: 'line' },
            { label: 'Jeddah', color: 'var(--series-2)', kind: 'line' },
            { label: 'Dammam', color: 'var(--series-3)', kind: 'line' },
            { label: 'Other cities', color: 'var(--series-muted)', kind: 'line' },
          ]}
          table={{
            columns: ['Quarter', ...cities],
            rows: quarters.map((q, i) => [q, ...cities.map((c) => index[c][i].toFixed(1))]),
            numeric: cities.map((_, i) => i + 1),
          }}
        >
          <LineChart
            labels={quarters}
            baseline={100}
            format={(v) => v.toFixed(0)}
            ariaLabel="Quarterly price index by city, 2022 Q1 equals 100"
            series={cities.map((c) => ({ key: c, values: index[c], color: CITY_COLOR[c], detail: (i: number) => `SAR ${fmtInt(median[c][i])}/m²` }))}
          />
        </ChartCard>

        <ChartCard
          title={`Riyadh ${pct(riyadh.change)}, next best ${pct(growth[1].change)}`}
          subtitle="Change in median home price per m², 2022 → 2024."
          legend={[
            { label: 'Riyadh', color: 'var(--series-1)' },
            { label: 'Other cities', color: 'var(--series-muted)' },
          ]}
          table={{
            columns: ['City', '2022 SAR/m²', '2024 SAR/m²', 'Change'],
            rows: growth.map((g) => [g.city, fmtInt(g.start), fmtInt(g.end), pct(g.change, 1)]),
            numeric: [1, 2, 3],
          }}
        >
          <BarChart
            ariaLabel="Price change 2022 to 2024 by city"
            labelWidth={84}
            formatTick={(v) => pct(v)}
            data={growth.map((g) => ({
              key: g.city,
              label: g.city,
              value: g.change,
              color: g.city === 'Riyadh' ? 'var(--series-1)' : 'var(--series-muted)',
              valueLabel: pct(g.change),
              tooltip: (
                <>
                  <p className="mb-1 font-semibold text-ink">{g.city}</p>
                  <TipRow label="2022 → 2024" value={pct(g.change, 1)} />
                  <TipRow label="SAR/m²" value={`${fmtInt(g.start)} → ${fmtInt(g.end)}`} strong={false} />
                </>
              ),
            }))}
          />
        </ChartCard>
      </div>
    </Section>
  );
}
