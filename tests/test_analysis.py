import numpy as np
import pytest

from analysis import (
    area_for_budget,
    design_matrix,
    district_table,
    price_distribution,
    quarterly_index,
    relative_price,
)


def test_price_distribution_is_ordered_and_consistent(cleaned):
    dist = price_distribution(cleaned.homes)
    assert list(dist["median"]) == sorted(dist["median"])
    assert (dist["q1"] <= dist["median"]).all() and (dist["median"] <= dist["q3"]).all()
    assert dist["n"].sum() == len(cleaned.homes)
    assert dist.index[-1] == "Riyadh"


def test_trend_index_starts_at_100(cleaned):
    idx = quarterly_index(cleaned.homes)
    assert len(idx) == 12  # 2022 Q1 .. 2024 Q4
    assert np.allclose(idx.iloc[0], 100)
    assert idx["Riyadh"].iloc[-1] == idx.iloc[-1].max()  # Riyadh grew fastest


def test_growth_and_districts(findings, cleaned):
    assert findings.growth.index[0] == "Riyadh"
    assert findings.growth.loc["Riyadh", "change"] > 2 * findings.growth_others_median
    riyadh = findings.riyadh_districts
    assert riyadh["median"].idxmax() == "Hittin" and riyadh["median"].idxmin() == "Al Shifa"
    assert "Unknown" not in district_table(cleaned.homes, "Jeddah").index


def test_relative_price_is_one_at_the_group_median(cleaned):
    rel = relative_price(cleaned.homes)
    medians = rel.groupby([cleaned.homes["city"], cleaned.homes["property_type"]]).median()
    assert np.allclose(medians, 1.0)


def test_age_effect_declines_with_age(findings):
    rel = findings.ages["relative"]
    assert rel.is_monotonic_decreasing
    assert rel.iloc[0] > 1.05  # new-build premium


def test_budget_area_is_budget_over_median(cleaned):
    area = area_for_budget(cleaned.clean, budget=2_000_000)
    apts = cleaned.clean[(cleaned.clean["property_type"] == "Apartment") & (cleaned.clean["year"] == 2024)]
    assert area["Riyadh"] == pytest.approx(2_000_000 / apts.loc[apts["city"] == "Riyadh", "price_per_sqm"].median())
    assert area.idxmax() == "Buraidah"


def test_hedonic_model_quality_and_effects(findings):
    m = findings.model
    assert m.r2 > 0.78
    assert m.median_abs_error < 0.2
    e = m.effects()
    assert 0.8 < e["area_elasticity"] < 1.0
    assert -0.02 < e["per_year_of_age"] < 0
    assert abs(e["per_bedroom"]) < 0.02
    assert m.city_effects()["Riyadh"] == 0 and m.city_effects().idxmin() == "Buraidah"


def test_manual_predict_matches_the_fitted_regression(cleaned, findings):
    """`predict` (and the browser estimator, which uses the same formula) must equal sklearn's own prediction."""
    m = findings.model
    X, _ = design_matrix(cleaned.homes)
    homes = cleaned.homes
    for i in [0, 100, 2000, 4000]:
        row = homes.iloc[i]
        manual = m.predict(row["city"], row["property_type"], row["area_sqm"], row["age_years"], row["bedrooms"], bool(row["furnished"]), X.iloc[i]["quarters_since_2022"])
        linear = m.intercept + float(X.iloc[i].to_numpy() @ m.coefs.to_numpy())
        assert manual == pytest.approx(np.exp(linear), rel=1e-9)


def test_insights_are_generated_from_the_numbers(findings):
    text = findings.insights()
    assert len(text) == 7
    assert f"{findings.model.r2:.0%}" in text[-1]
    assert f"{findings.city_prices.loc['Riyadh', 'median']:,.0f}" in text[0]
    assert "Hittin" in text[2]
