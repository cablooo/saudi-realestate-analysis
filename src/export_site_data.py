"""
Export the analysis as one JSON file for the interactive report site (site/).

Only aggregates and model coefficients are exported, never row-level data, and the output
is deterministic (no timestamps), so a test can check that the committed file is current.

Usage:
    python src/export_site_data.py          # writes site/src/data/report.json
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from analysis import (
    AGE_LABELS,
    HIGHLIGHT_CITIES,
    NORTH_RIYADH,
    city_type_matrix,
    compute_findings,
    district_table,
    price_distribution,
    quarterly_index,
    quarterly_median,
    quarters_since_start,
)
from cleaning import CITY_ALIASES, DATA_PATH, HOME_TYPES, PROPERTY_TYPES, ROOT, Cleaned, clean_listings, load_raw

OUT = ROOT / "site" / "src" / "data" / "report.json"
PRICE_DATE = pd.Timestamp("2024-12-31")  # the estimator prices homes as of the end of the data


def _num(x: Any, digits: int = 0) -> float | int | None:
    """JSON-safe rounded number (NaN -> null)."""
    if x is None or (isinstance(x, float) and math.isnan(x)) or (isinstance(x, (np.floating,)) and np.isnan(x)):
        return None
    v = round(float(x), digits)
    return int(v) if digits == 0 else v


def _segments(clean: pd.DataFrame, homes: pd.DataFrame) -> dict[str, pd.DataFrame]:
    """The slices the site can filter by: all homes, or one property type."""
    out = {"homes": homes}
    out.update({t: clean[clean["property_type"] == t] for t in PROPERTY_TYPES})
    return out


def build_report(data: Cleaned, raw: pd.DataFrame) -> dict[str, Any]:
    clean, homes = data.clean, data.homes
    f = compute_findings(data)
    model = f.model
    segments = _segments(clean, homes)

    distribution = {
        key: [{"city": c, "median": _num(r["median"]), "q1": _num(r["q1"]), "q3": _num(r["q3"]), "n": int(r["n"])} for c, r in price_distribution(df).iterrows()]
        for key, df in segments.items()
    }
    districts = {
        key: {
            city: [
                {"district": d, "median": _num(r["median"]), "n": int(r["count"]), **({"north": d in NORTH_RIYADH} if city == "Riyadh" else {})}
                for d, r in district_table(df, city).iterrows()
            ]
            for city in sorted(df["city"].unique())
        }
        for key, df in segments.items()
    }

    med, cnt = city_type_matrix(clean)
    index, medians = quarterly_index(homes), quarterly_median(homes)
    latest = clean[clean["year"] == clean["year"].max()]

    # Raw spellings that cleaning folded into each city
    raw_city = raw["city"].drop_duplicates()
    spellings: dict[str, list[str]] = {}
    for spelling in sorted(raw_city):
        canonical = spelling.strip().title()
        canonical = CITY_ALIASES.get(canonical, canonical)
        if spelling != canonical:
            spellings.setdefault(canonical, []).append(spelling)

    flagged = data.flagged.sort_values("price_per_sqm", ascending=False)
    examples = pd.concat([flagged.head(3), flagged.tail(3)])

    ranges = {}
    for t in HOME_TYPES:
        d = homes[homes["property_type"] == t]
        ranges[t] = {
            "area_min": _num(d["area_sqm"].quantile(0.02)),
            "area_max": _num(d["area_sqm"].quantile(0.98)),
            "area_typical": _num(d["area_sqm"].median()),
            "bedrooms_min": int(d["bedrooms"].min()),
            "bedrooms_max": int(d["bedrooms"].max()),
            "bedrooms_typical": int(d["bedrooms"].median()),
            "age_max": int(d["age_years"].quantile(0.98)),
        }

    return {
        "meta": {
            "title": "Saudi residential property prices, 2022–2024",
            "synthetic": True,
            "first_listing": clean["listing_date"].min().date().isoformat(),
            "last_listing": clean["listing_date"].max().date().isoformat(),
            "cities": sorted(clean["city"].unique()),
            "property_types": PROPERTY_TYPES,
            "home_types": HOME_TYPES,
            "highlight_cities": HIGHLIGHT_CITIES,
        },
        "cleaning": {
            **data.report.as_dict(),
            "spellings": spellings,
            "outlier_examples": [
                {"city": r["city"], "type": r["property_type"], "area_sqm": int(r["area_sqm"]), "price_sar": int(r["price_sar"]), "price_per_sqm": _num(r["price_per_sqm"])}
                for _, r in examples.iterrows()
            ],
        },
        "insights": f.insights(),
        "headline": {
            "riyadh_median": _num(f.city_prices.loc["Riyadh", "median"]),
            "cheapest_city": f.city_prices["median"].idxmin(),
            "cheapest_median": _num(f.city_prices["median"].min()),
            "riyadh_growth": _num(f.growth.loc["Riyadh", "change"], 4),
            "others_growth_median": _num(f.growth_others_median, 4),
        },
        "distribution": distribution,
        "districts": districts,
        "matrix": {
            "cities": list(med.index),
            "types": list(med.columns),
            "median": [[_num(v) for v in row] for row in med.to_numpy()],
            "n": cnt.to_numpy().tolist(),
        },
        "trend": {
            "quarters": [f"{p.year} Q{p.quarter}" for p in index.index],
            "index": {c: [_num(v, 1) for v in index[c]] for c in index.columns},
            "median": {c: [_num(v) for v in medians[c]] for c in medians.columns},
        },
        "growth": [{"city": c, "start": _num(r["start"]), "end": _num(r["end"]), "change": _num(r["change"], 4)} for c, r in f.growth.iterrows()],
        "affordability": {
            "year": int(latest["year"].iloc[0]),
            "median_ppsqm": {t: {c: _num(v, 2) for c, v in latest[latest["property_type"] == t].groupby("city")["price_per_sqm"].median().items()} for t in PROPERTY_TYPES},
        },
        "age_effect": [{"band": b, "relative": _num(r["relative"], 3), "n": int(r["n"])} for b, r in f.ages.reindex(AGE_LABELS).iterrows()],
        "furnished_premium": _num(f.furnished, 6),
        "elasticity": {c: _num(v, 3) for c, v in f.elasticity.items()},
        "model": {
            "intercept": model.intercept,
            "coefs": {k: float(v) for k, v in model.coefs.items()},
            "baseline_city": model.baseline_city,
            "baseline_type": model.baseline_type,
            "r2": _num(model.r2, 4),
            "median_abs_error": _num(model.median_abs_error, 4),
            "n_train": model.n_train,
            "n_test": model.n_test,
            "price_date": PRICE_DATE.date().isoformat(),
            "quarters_at_price_date": float(quarters_since_start(pd.Series([PRICE_DATE])).iloc[0]),
            "effects": {k: _num(v, 6) for k, v in model.effects().items()},
            "city_effects": {k: _num(v, 6) for k, v in model.city_effects().items()},
            "type_effects": {k: _num(v, 6) for k, v in model.type_effects().items()},
            "ranges": ranges,
        },
    }


def render(report: dict[str, Any]) -> str:
    return json.dumps(report, ensure_ascii=False, indent=1) + "\n"


def main(path: Path = DATA_PATH, out: Path = OUT) -> Path:
    raw = load_raw(path)
    report = build_report(clean_listings(raw), raw)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(render(report), encoding="utf-8", newline="\n")
    return out


if __name__ == "__main__":
    print(f"Wrote {main().relative_to(ROOT)}")
