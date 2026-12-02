import json
import math

import pytest

from export_site_data import OUT, build_report, render


@pytest.fixture(scope="module")
def report(cleaned, raw):
    return build_report(cleaned, raw)


def test_report_is_strict_json(report):
    json.dumps(report, allow_nan=False)  # no NaN/Infinity, which browsers cannot parse


def test_report_structure(report):
    assert len(report["meta"]["cities"]) == 9
    assert set(report["distribution"]) == {"homes", "Apartment", "Floor", "Townhouse", "Villa", "Land"}
    assert len(report["distribution"]["homes"]) == 9
    assert len(report["matrix"]["median"]) == 9 and all(len(r) == 5 for r in report["matrix"]["median"])
    trend = report["trend"]
    assert len(trend["quarters"]) == 12 and all(len(v) == 12 for v in trend["index"].values())
    assert all(v[0] == 100 for v in trend["index"].values())
    assert sum(report["cleaning"]["spellings"].values(), []) and "Riyadh" in report["cleaning"]["spellings"]
    assert len(report["insights"]) == 7
    north = [d for d in report["districts"]["homes"]["Riyadh"] if d.get("north")]
    assert len(north) == 7


def test_committed_report_is_up_to_date(report):
    """Re-run `python src/export_site_data.py` if this fails: the site must show the current analysis."""
    assert OUT.read_text(encoding="utf-8") == render(report)


def test_browser_formula_matches_model(report, findings):
    """The site's estimator rebuilds log price from the exported coefficients; check that formula here."""
    m = report["model"]
    c = m["coefs"]

    def browser_estimate(city, ptype, area, age, beds, furnished):
        log_price = (
            m["intercept"] + c["log_area"] * math.log(area) + c["age_years"] * age + c["bedrooms"] * beds
            + c["furnished"] * (1 if furnished else 0) + c["quarters_since_2022"] * m["quarters_at_price_date"]
            + c.get(f"city_{city}", 0) + c.get(f"property_type_{ptype}", 0)
        )
        return math.exp(log_price)

    for args in [("Riyadh", "Apartment", 140, 5, 3, False), ("Buraidah", "Villa", 400, 12, 5, False), ("Jeddah", "Apartment", 120, 0, 2, True)]:
        expected = findings.model.predict(*args, quarters_since_2022=m["quarters_at_price_date"])
        assert browser_estimate(*args) == pytest.approx(expected, rel=1e-12)
