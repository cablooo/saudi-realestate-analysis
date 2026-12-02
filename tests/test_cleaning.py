import numpy as np
import pandas as pd

from cleaning import HOME_TYPES, MIN_AREA_SQM, clean_listings, flag_outliers, normalise_city

CITIES = {"Abha", "Buraidah", "Dammam", "Jeddah", "Khobar", "Madinah", "Makkah", "Riyadh", "Tabuk"}


def test_city_spellings_are_normalised():
    messy = pd.Series([" riyadh", "RIYADH", "Ar Riyadh", "Riyadh ", "Jiddah", "jeddah", "Al-Khobar", "Al Khobar", "Mecca", "Makkah Al Mukarramah", "Medina", "Al Madinah"])
    assert list(normalise_city(messy)) == ["Riyadh"] * 4 + ["Jeddah"] * 2 + ["Khobar"] * 2 + ["Makkah"] * 2 + ["Madinah"] * 2


def test_clean_dataset_shape_and_report(cleaned):
    clean, report = cleaned.clean, cleaned.report
    assert set(clean["city"]) == CITIES
    assert clean["listing_id"].is_unique
    assert report.duplicates_removed == 45
    assert report.raw_rows - report.duplicates_removed - report.outliers_removed == report.clean_rows == len(clean)
    assert report.homes + report.land == report.clean_rows
    assert report.city_spellings == 23 and report.cities == 9


def test_imputation_only_where_meaningful(cleaned):
    clean = cleaned.clean
    homes = clean[clean["property_type"].isin(HOME_TYPES)]
    land = clean[clean["property_type"] == "Land"]
    assert homes[["bedrooms", "bathrooms", "age_years"]].notna().all().all()
    assert land[["bedrooms", "bathrooms", "age_years"]].isna().all().all()  # land has no rooms or age
    assert (clean["district"] == "Unknown").sum() > 0 and clean["district"].notna().all()


def test_outliers_are_the_data_entry_errors(cleaned):
    flagged, clean = cleaned.flagged, cleaned.clean
    assert len(flagged) == cleaned.report.outliers_removed == 19
    # every flagged row is either an impossible area or an implausible (extra-zero) price
    assert ((flagged["area_sqm"] < MIN_AREA_SQM) | (flagged["price_per_sqm"] > 15_000)).all()
    assert clean["area_sqm"].min() >= MIN_AREA_SQM
    # nothing genuine is lost: the clean data keeps expensive-but-plausible homes
    assert clean.loc[clean["property_type"] != "Land", "price_per_sqm"].max() > 8_000


def test_outlier_rule_is_per_property_type():
    """SAR 5,000/m² is ordinary for an apartment but an obvious error for a land plot."""
    rng = np.random.default_rng(0)
    df = pd.DataFrame(
        [{"property_type": "Apartment", "area_sqm": 150, "price_per_sqm": 5000 * rng.lognormal(0, 0.1)} for _ in range(60)]
        + [{"property_type": "Land", "area_sqm": 600, "price_per_sqm": 1500 * rng.lognormal(0, 0.1)} for _ in range(60)]
    )
    df.loc[0, "price_per_sqm"] = 50_000  # apartment price with an extra zero
    df.loc[1, "area_sqm"] = 12  # impossible area
    df.loc[2, "price_per_sqm"] = 5_000  # a normal apartment
    df.loc[60, "price_per_sqm"] = 5_000  # land at apartment prices
    flags = flag_outliers(df)
    assert flags[0] and flags[1] and flags[60]
    assert not flags[2]
    assert flags.sum() == 3


def test_cleaning_does_not_mutate_input(raw):
    before = raw.copy()
    clean_listings(raw)
    pd.testing.assert_frame_equal(raw, before)
