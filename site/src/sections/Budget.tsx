import { useId, useState } from 'react';
import { BarChart } from '../charts/BarChart';
import { ChartCard } from '../charts/ChartCard';
import { TipRow } from '../charts/Tooltip';
import { FilterRow, Section, Segmented } from '../components/ui';
import { compact, fmtInt } from '../lib/format';
import { report, type PropertyType } from '../lib/report';

const TYPES: { value: PropertyType; label: string }[] = report.meta.property_types.map((t) => ({ value: t, label: t }));

export function Budget() {
  const id = useId();
  const [budget, setBudget] = useState(1_000_000);
  const [type, setType] = useState<PropertyType>('Apartment');
  const { year, median_ppsqm } = report.affordability;
  const prices = median_ppsqm[type];
  const rows = Object.entries(prices)
    .map(([city, ppsqm]) => ({ city, ppsqm, area: budget / ppsqm }))
    .sort((a, b) => b.area - a.area);
  const typical = type === 'Land' ? null : report.model.ranges[type].area_typical;
  const most = rows[0];
  const least = rows[rows.length - 1];
  const noun = type === 'Land' ? 'land' : type.toLowerCase();

  return (
    <Section
      id="budget"
      kicker="03 · Affordability"
      title="What your budget buys, city by city"
      intro={<p>Floor area you could buy at {year} median asking prices. Drag the budget and switch the property type; the chart and table update together.</p>}
    >
      <FilterRow>
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor={`${id}-budget`} className="text-sm text-ink-2">
            Budget
          </label>
          <input id={`${id}-budget`} type="range" min={300_000} max={5_000_000} step={50_000} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="w-56" />
          <output htmlFor={`${id}-budget`} className="min-w-24 text-lg font-semibold text-ink">
            SAR {compact(budget)}
          </output>
        </div>
        <Segmented label="Property type" value={type} options={TYPES} onChange={setType} />
      </FilterRow>

      <ChartCard
        title={`SAR ${compact(budget)} buys ${fmtInt(most.area)} m² of ${noun} in ${most.city}, but ${fmtInt(least.area)} m² in ${least.city}`}
        subtitle={typical ? `The vertical rule marks a typical ${noun} (${typical} m²) in this dataset.` : `Land plots, priced per m² of plot area.`}
        table={{
          columns: ['City', `Median SAR/m² (${year})`, 'Area for budget (m²)'],
          rows: rows.map((r) => [r.city, fmtInt(r.ppsqm), fmtInt(r.area)]),
          numeric: [1, 2],
        }}
      >
        <BarChart
          ariaLabel={`Area purchasable for SAR ${compact(budget)} by city`}
          reference={typical ? { value: typical, label: `typical ${noun}` } : undefined}
          data={rows.map((r) => ({
            key: r.city,
            label: r.city,
            value: r.area,
            valueLabel: `${fmtInt(r.area)} m²`,
            tooltip: (
              <>
                <p className="mb-1 font-semibold text-ink">{r.city}</p>
                <TipRow label="for your budget" value={`${fmtInt(r.area)} m²`} />
                <TipRow label={`median ${year}`} value={`SAR ${fmtInt(r.ppsqm)}/m²`} strong={false} />
              </>
            ),
          }))}
        />
      </ChartCard>
    </Section>
  );
}
