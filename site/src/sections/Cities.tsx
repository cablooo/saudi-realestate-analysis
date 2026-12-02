import { useState } from 'react';
import { BarChart } from '../charts/BarChart';
import { ChartCard } from '../charts/ChartCard';
import { Heatmap } from '../charts/Heatmap';
import { RangeChart } from '../charts/RangeChart';
import { TipRow } from '../charts/Tooltip';
import { FilterRow, Section, Segmented, Select } from '../components/ui';
import { fmtInt } from '../lib/format';
import { report, type Segment } from '../lib/report';

const SEGMENTS: { value: Segment; label: string }[] = [
  { value: 'homes', label: 'All homes' },
  { value: 'Apartment', label: 'Apartment' },
  { value: 'Floor', label: 'Floor' },
  { value: 'Townhouse', label: 'Townhouse' },
  { value: 'Villa', label: 'Villa' },
  { value: 'Land', label: 'Land' },
];
const PLURAL: Record<Segment, string> = { homes: 'all homes', Apartment: 'apartments', Floor: 'floors', Townhouse: 'townhouses', Villa: 'villas', Land: 'land' };
const MIN_DISTRICT_LISTINGS = 5;

// Heatmap headline numbers, computed from the matrix
const apt = report.matrix.median.map((row) => row[0] ?? 0);
const cityRange = Math.max(...apt) / Math.min(...apt);
const homeCols = report.matrix.types.map((t, j) => (t === 'Land' ? -1 : j)).filter((j) => j >= 0);
const pctWithin = Math.ceil(
  (Math.max(...report.matrix.median.map((row) => {
    const v = homeCols.map((j) => row[j] ?? 0);
    return Math.max(...v) / Math.min(...v);
  })) - 1) * 100,
);

export function Cities() {
  const [segment, setSegment] = useState<Segment>('homes');
  const [city, setCity] = useState('Riyadh');
  const label = PLURAL[segment];
  const dist = report.distribution[segment];
  const top = [...dist].sort((a, b) => b.median - a.median);
  const districts = (report.districts[segment][city] ?? []).filter((d) => d.n >= MIN_DISTRICT_LISTINGS).sort((a, b) => b.median - a.median);
  const isRiyadh = city === 'Riyadh';
  const spread = districts.length > 1 ? districts[0].median / districts[districts.length - 1].median : null;

  return (
    <Section
      id="cities"
      kicker="01 · Place"
      title="City sets the price level, and district decides the rest"
      intro={
        <p>
          Price per square metre normalises for size, so a studio and a villa can be compared. Below the overview, pick a property type to re-draw the city and district charts: the dot is the median listing and the bar spans the middle half of listings.
        </p>
      }
    >
      <ChartCard
        className="mb-10"
        title="City moves the price far more than property type does"
        subtitle={`Median asking price per m² (SAR), all listings 2022–2024. Apartment prices vary ${cityRange.toFixed(1)}× between cities; within any one city, home types differ by at most ${pctWithin}%.`}
        table={{
          columns: ['City', ...report.matrix.types],
          rows: report.matrix.cities.map((c, i) => [c, ...report.matrix.median[i].map((v) => (v === null ? '–' : fmtInt(v)))]),
          numeric: [1, 2, 3, 4, 5],
        }}
      >
        <Heatmap rows={report.matrix.cities} cols={report.matrix.types} values={report.matrix.median} counts={report.matrix.n} />
      </ChartCard>

      <FilterRow>
        <Segmented label="Property type" value={segment} options={SEGMENTS} onChange={setSegment} />
        <Select id="district-city" label="Districts in" value={city} options={report.meta.cities} onChange={setCity} />
      </FilterRow>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard
          title={`${top[0].city} is the most expensive city for ${label}`}
          subtitle={`Asking price per m² (SAR), ${label}, 2022–2024. ${top[0].city} is ${(top[0].median / top[top.length - 1].median).toFixed(1)}× ${top[top.length - 1].city}.`}
          table={{
            columns: ['City', 'Median SAR/m²', 'Lower quartile', 'Upper quartile', 'Listings'],
            rows: top.map((r) => [r.city, fmtInt(r.median), fmtInt(r.q1), fmtInt(r.q3), fmtInt(r.n)]),
            numeric: [1, 2, 3, 4],
          }}
        >
          <RangeChart data={dist} />
        </ChartCard>

        <ChartCard
          title={spread ? `Inside ${city}, the priciest district is ${spread.toFixed(1)}× the cheapest` : `Not enough ${label} listings to compare ${city}'s districts`}
          subtitle={`Median asking price per m² (SAR) by district, ${label}. Districts with at least ${MIN_DISTRICT_LISTINGS} listings.`}
          legend={
            isRiyadh
              ? [
                  { label: 'North Riyadh', color: 'var(--series-1)' },
                  { label: 'Other districts', color: 'var(--series-muted)' },
                ]
              : undefined
          }
          table={{
            columns: ['District', 'Median SAR/m²', 'Listings'],
            rows: districts.map((d) => [d.district, fmtInt(d.median), d.n]),
            numeric: [1, 2],
          }}
        >
          {districts.length ? (
            <BarChart
              ariaLabel={`Median price per square metre by district in ${city}`}
              labelWidth={138}
              rowHeight={districts.length > 10 ? 24 : 30}
              data={districts.map((d) => ({
                key: d.district,
                label: d.district,
                value: d.median,
                color: isRiyadh && !d.north ? 'var(--series-muted)' : 'var(--series-1)',
                valueLabel: fmtInt(d.median),
                tooltip: (
                  <>
                    <p className="mb-1 font-semibold text-ink">{d.district}</p>
                    <TipRow label="median SAR/m²" value={fmtInt(d.median)} />
                    <TipRow label="listings" value={fmtInt(d.n)} strong={false} />
                  </>
                ),
              }))}
            />
          ) : (
            <p className="py-10 text-center text-sm text-ink-2">No district in {city} has {MIN_DISTRICT_LISTINGS}+ {label} listings.</p>
          )}
        </ChartCard>
      </div>

    </Section>
  );
}
