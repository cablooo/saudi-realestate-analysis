"""
Cleaning steps for the listings dataset.

Used by the notebook, the tests and the site export, so every consumer works from the
same clean data. Each step is deliberately simple and explainable:

1. drop exact duplicate rows (re-posted listings)
2. normalise city spellings with an alias map
3. label unknown districts; impute bathrooms and age only for homes (land has neither)
4. derive price per m², year and quarter
5. flag outliers *within each property type* on log price per m² (3 x IQR) plus
   physically impossible areas
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "saudi_property_listings.csv"

PROPERTY_TYPES = ["Apartment", "Floor", "Townhouse", "Villa", "Land"]
HOME_TYPES = PROPERTY_TYPES[:4]

CITY_ALIASES = {
    "Ar Riyadh": "Riyadh",
    "Jiddah": "Jeddah",
    "Al Khobar": "Khobar",
    "Al-Khobar": "Khobar",
    "Mecca": "Makkah",
    "Makkah Al Mukarramah": "Makkah",
    "Medina": "Madinah",
    "Al Madinah": "Madinah",
}

MIN_AREA_SQM = 40  # nothing smaller is a real home or plot: an area typed into the wrong field
IQR_K = 3.0  # how far beyond the quartiles (of log price per m²) a listing must be to be flagged


@dataclass(frozen=True)
class CleaningReport:
    """What each cleaning step changed: shown in the notebook and on the report site."""

    raw_rows: int
    duplicates_removed: int
    city_spellings: int
    cities: int
    districts_unknown: int
    bathrooms_imputed: int
    age_imputed: int
    outliers_removed: int
    clean_rows: int
    homes: int
    land: int

    def as_dict(self) -> dict[str, int]:
        return asdict(self)


@dataclass(frozen=True)
class Cleaned:
    clean: pd.DataFrame  # analysis-ready rows (outliers removed)
    flagged: pd.DataFrame  # rows removed as outliers, kept for inspection
    report: CleaningReport

    @property
    def homes(self) -> pd.DataFrame:
        """Built homes only (land plots excluded)."""
        return self.clean[self.clean["property_type"] != "Land"]


def load_raw(path: Path = DATA_PATH) -> pd.DataFrame:
    return pd.read_csv(path, parse_dates=["listing_date"])


def normalise_city(city: pd.Series) -> pd.Series:
    """' riyadh', 'RIYADH', 'Ar Riyadh' -> 'Riyadh'."""
    return city.str.strip().str.title().replace(CITY_ALIASES)


def flag_outliers(df: pd.DataFrame) -> pd.Series:
    """True for listings whose price per m² is implausible for their property type, or whose area is impossible."""
    log_ppsqm = np.log(df["price_per_sqm"])
    by_type = log_ppsqm.groupby(df["property_type"])
    q1 = by_type.transform(lambda s: s.quantile(0.25))
    q3 = by_type.transform(lambda s: s.quantile(0.75))
    iqr = q3 - q1
    return (log_ppsqm < q1 - IQR_K * iqr) | (log_ppsqm > q3 + IQR_K * iqr) | (df["area_sqm"] < MIN_AREA_SQM)


def clean_listings(raw: pd.DataFrame) -> Cleaned:
    df = raw.copy()

    # 1) Exact duplicate rows
    n_dupes = int(df.duplicated().sum())
    df = df.drop_duplicates()
    if not df["listing_id"].is_unique:
        raise ValueError("listing_id is still not unique after removing exact duplicates")

    # 2) City spellings
    spellings = int(df["city"].nunique())
    df["city"] = normalise_city(df["city"])

    # 3) Missing values: impute only where the value is meaningful
    districts_unknown = int(df["district"].isna().sum())
    df["district"] = df["district"].fillna("Unknown")
    residential = df["property_type"] != "Land"
    bathrooms_missing = int(df.loc[residential, "bathrooms"].isna().sum())
    df.loc[residential, "bathrooms"] = df.loc[residential, "bathrooms"].fillna(df.loc[residential, "bedrooms"])
    age_missing = int(df.loc[residential, "age_years"].isna().sum())
    age_median = df[residential].groupby("property_type")["age_years"].transform("median")
    df.loc[residential, "age_years"] = df.loc[residential, "age_years"].fillna(age_median)

    # 4) Derived fields
    df["price_per_sqm"] = df["price_sar"] / df["area_sqm"]
    df["year"] = df["listing_date"].dt.year
    df["quarter"] = df["listing_date"].dt.to_period("Q")
    df["furnished"] = df["furnished"].eq("Yes")

    # 5) Outliers
    is_outlier = flag_outliers(df)
    clean = df.loc[~is_outlier].copy()
    homes = int((clean["property_type"] != "Land").sum())

    report = CleaningReport(
        raw_rows=len(raw),
        duplicates_removed=n_dupes,
        city_spellings=spellings,
        cities=int(clean["city"].nunique()),
        districts_unknown=districts_unknown,
        bathrooms_imputed=bathrooms_missing,
        age_imputed=age_missing,
        outliers_removed=int(is_outlier.sum()),
        clean_rows=len(clean),
        homes=homes,
        land=len(clean) - homes,
    )
    return Cleaned(clean=clean, flagged=df.loc[is_outlier].copy(), report=report)


def load_clean(path: Path = DATA_PATH) -> Cleaned:
    return clean_listings(load_raw(path))
