/** Typed access to the analysis export (src/export_site_data.py -> site/src/data/report.json). */
import raw from '../data/report.json';

export type PropertyType = 'Apartment' | 'Floor' | 'Townhouse' | 'Villa' | 'Land';
export type HomeType = Exclude<PropertyType, 'Land'>;
export type Segment = 'homes' | PropertyType;

export interface CityStat {
  city: string;
  median: number;
  q1: number;
  q3: number;
  n: number;
}
export interface DistrictStat {
  district: string;
  median: number;
  n: number;
  north?: boolean;
}
export interface TypeRange {
  area_min: number;
  area_max: number;
  area_typical: number;
  bedrooms_min: number;
  bedrooms_max: number;
  bedrooms_typical: number;
  age_max: number;
}

export interface Report {
  meta: { title: string; synthetic: boolean; first_listing: string; last_listing: string; cities: string[]; property_types: PropertyType[]; home_types: HomeType[]; highlight_cities: string[] };
  cleaning: {
    raw_rows: number;
    duplicates_removed: number;
    city_spellings: number;
    cities: number;
    districts_unknown: number;
    bathrooms_imputed: number;
    age_imputed: number;
    outliers_removed: number;
    clean_rows: number;
    homes: number;
    land: number;
    spellings: Record<string, string[]>;
    outlier_examples: { city: string; type: string; area_sqm: number; price_sar: number; price_per_sqm: number }[];
  };
  insights: string[];
  headline: { riyadh_median: number; cheapest_city: string; cheapest_median: number; riyadh_growth: number; others_growth_median: number };
  distribution: Record<Segment, CityStat[]>;
  districts: Record<Segment, Record<string, DistrictStat[]>>;
  matrix: { cities: string[]; types: PropertyType[]; median: (number | null)[][]; n: number[][] };
  trend: { quarters: string[]; index: Record<string, number[]>; median: Record<string, number[]> };
  growth: { city: string; start: number; end: number; change: number }[];
  affordability: { year: number; median_ppsqm: Record<PropertyType, Record<string, number>> };
  age_effect: { band: string; relative: number; n: number }[];
  furnished_premium: number;
  elasticity: Record<string, number>;
  model: {
    intercept: number;
    coefs: Record<string, number>;
    baseline_city: string;
    baseline_type: string;
    r2: number;
    median_abs_error: number;
    n_train: number;
    n_test: number;
    price_date: string;
    quarters_at_price_date: number;
    effects: { area_elasticity: number; per_year_of_age: number; per_bedroom: number; furnished: number; per_year_market_trend: number };
    city_effects: Record<string, number>;
    type_effects: Record<string, number>;
    ranges: Record<HomeType, TypeRange>;
  };
}

export const report = raw as unknown as Report;

export interface HomeSpec {
  city: string;
  type: HomeType;
  area: number;
  age: number;
  bedrooms: number;
  furnished: boolean;
}

/**
 * Typical asking price from the hedonic model. Same formula as `HedonicModel.predict` in
 * src/analysis.py (a pytest checks the two agree on the exported coefficients).
 */
export function estimatePrice(spec: HomeSpec, m = report.model): number {
  const c = m.coefs;
  const logPrice =
    m.intercept +
    c.log_area * Math.log(spec.area) +
    c.age_years * spec.age +
    c.bedrooms * spec.bedrooms +
    c.furnished * (spec.furnished ? 1 : 0) +
    c.quarters_since_2022 * m.quarters_at_price_date +
    (c[`city_${spec.city}`] ?? 0) +
    (c[`property_type_${spec.type}`] ?? 0);
  return Math.exp(logPrice);
}
