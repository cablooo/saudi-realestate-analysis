"""
The analysis itself: every number in the notebook, README and report site comes from here.

Functions take the cleaned frames from `cleaning.py` and return plain pandas objects, so the
notebook can chart them and the tests can check them.
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score
from sklearn.model_selection import train_test_split

from cleaning import HOME_TYPES, Cleaned

HIGHLIGHT_CITIES = ["Riyadh", "Jeddah", "Dammam"]
NORTH_RIYADH = {"Hittin", "Al Malqa", "Al Aqiq", "Al Narjis", "Al Nakheel", "Al Yasmin", "Al Sahafa"}
AGE_BINS = [-1, 1, 5, 10, 15, 20, 40]
AGE_LABELS = ["0–1", "2–5", "6–10", "11–15", "16–20", "21+"]
MODEL_START = pd.Timestamp("2022-01-01")
DAYS_PER_QUARTER = 91.3


# ---------------------------------------------------------------- prices by place and type


def price_distribution(df: pd.DataFrame, by: str = "city") -> pd.DataFrame:
    """Median, quartiles and count of price per m² per group, cheapest first."""
    g = df.groupby(by)["price_per_sqm"]
    out = pd.DataFrame({
        "median": g.median(),
        "q1": g.quantile(0.25),
        "q3": g.quantile(0.75),
        "n": g.size(),
    })
    return out.sort_values("median")


def city_type_matrix(clean: pd.DataFrame, types: list[str] | None = None) -> tuple[pd.DataFrame, pd.DataFrame]:
    """(median price per m², listing count) by city x property type; rows ordered by apartment price."""
    types = types or ["Apartment", "Floor", "Townhouse", "Villa", "Land"]
    median = clean.pivot_table(index="city", columns="property_type", values="price_per_sqm", aggfunc="median")[types]
    count = clean.pivot_table(index="city", columns="property_type", values="price_per_sqm", aggfunc="size")[types]
    order = median["Apartment"].sort_values(ascending=False).index
    return median.loc[order], count.loc[order].fillna(0).astype(int)


def district_table(df: pd.DataFrame, city: str, min_listings: int = 1) -> pd.DataFrame:
    """Median price per m² and listing count per district of one city (unknown districts excluded)."""
    d = df[(df["city"] == city) & (df["district"] != "Unknown")]
    out = d.groupby("district")["price_per_sqm"].agg(["median", "count"]).sort_values("median")
    return out[out["count"] >= min_listings]


def district_spread(table: pd.DataFrame) -> float:
    return float(table["median"].max() / table["median"].min())


# ---------------------------------------------------------------- trends


def quarterly_median(homes: pd.DataFrame, smooth: int = 2) -> pd.DataFrame:
    """Median price per m² by quarter (columns = cities), with a light rolling mean over quarter-to-quarter noise."""
    trend = homes.groupby(["city", "quarter"])["price_per_sqm"].median().unstack("city")
    return trend.rolling(smooth, min_periods=1).mean()


def quarterly_index(homes: pd.DataFrame, smooth: int = 2) -> pd.DataFrame:
    """Quarterly medians indexed to the first quarter = 100, so cities at different price levels share one axis."""
    trend = quarterly_median(homes, smooth)
    return trend.div(trend.iloc[0]).mul(100)


def yearly_change(homes: pd.DataFrame, start: int = 2022, end: int = 2024) -> pd.DataFrame:
    yearly = homes.pivot_table(index="city", columns="year", values="price_per_sqm", aggfunc="median")
    out = pd.DataFrame({"start": yearly[start], "end": yearly[end], "change": yearly[end] / yearly[start] - 1})
    return out.sort_values("change", ascending=False)


# ---------------------------------------------------------------- drivers


def area_elasticity(homes: pd.DataFrame, cities: list[str] | None = None, property_type: str = "Apartment") -> pd.Series:
    """Slope of log price on log area: 0.9 means a 10% larger home costs ~9% more."""
    cities = cities or HIGHLIGHT_CITIES
    out = {}
    for city in cities:
        d = homes[(homes["property_type"] == property_type) & (homes["city"] == city)]
        out[city] = float(np.polyfit(np.log(d["area_sqm"]), np.log(d["price_sar"]), 1)[0])
    return pd.Series(out, name="area elasticity")


def relative_price(homes: pd.DataFrame) -> pd.Series:
    """Each home's price per m² divided by the median of its city x type group (1.0 = typical)."""
    group_median = homes.groupby(["city", "property_type"])["price_per_sqm"].transform("median")
    return homes["price_per_sqm"] / group_median


def age_effect(homes: pd.DataFrame) -> pd.DataFrame:
    rel = relative_price(homes)
    bands = pd.cut(homes["age_years"], bins=AGE_BINS, labels=AGE_LABELS)
    g = rel.groupby(bands, observed=True)
    return pd.DataFrame({"relative": g.median(), "n": g.size()})


def furnished_premium(homes: pd.DataFrame) -> float:
    """How much more per m² furnished apartments list for, like for like."""
    apts = homes["property_type"] == "Apartment"
    by_furnishing = relative_price(homes)[apts].groupby(homes.loc[apts, "furnished"]).median()
    return float(by_furnishing[True] / by_furnishing[False] - 1)


def area_for_budget(clean: pd.DataFrame, budget: float = 1_000_000, year: int = 2024, property_type: str = "Apartment") -> pd.Series:
    """Floor area (m²) the budget buys at that year's median price per m², per city."""
    d = clean[(clean["property_type"] == property_type) & (clean["year"] == year)]
    return (budget / d.groupby("city")["price_per_sqm"].median()).sort_values()


# ---------------------------------------------------------------- hedonic model

NUMERIC_FEATURES = ["log_area", "age_years", "bedrooms", "furnished", "quarters_since_2022"]


def quarters_since_start(dates: pd.Series) -> pd.Series:
    return (dates - MODEL_START).dt.days / DAYS_PER_QUARTER


def design_matrix(homes: pd.DataFrame, baseline_city: str = "Riyadh", baseline_type: str = "Apartment") -> tuple[pd.DataFrame, pd.Series]:
    d = homes.copy()
    d["log_area"] = np.log(d["area_sqm"])
    d["quarters_since_2022"] = quarters_since_start(d["listing_date"])
    X = pd.get_dummies(d[[*NUMERIC_FEATURES, "city", "property_type"]], columns=["city", "property_type"], dtype=float)
    X = X.drop(columns=[f"city_{baseline_city}", f"property_type_{baseline_type}"])
    return X, np.log(d["price_sar"])


@dataclass
class HedonicModel:
    """Linear regression on log price; coefficients read as (approximate) percentage effects."""

    intercept: float
    coefs: pd.Series
    r2: float
    median_abs_error: float
    n_train: int
    n_test: int
    baseline_city: str = "Riyadh"
    baseline_type: str = "Apartment"
    cities: list[str] = field(default_factory=list)
    types: list[str] = field(default_factory=list)

    def predict(self, city: str, property_type: str, area_sqm: float, age_years: float, bedrooms: float, furnished: bool, quarters_since_2022: float) -> float:
        """Typical asking price (SAR) for one home. Mirrors the formula the report site runs in the browser."""
        log_price = (
            self.intercept
            + self.coefs["log_area"] * np.log(area_sqm)
            + self.coefs["age_years"] * age_years
            + self.coefs["bedrooms"] * bedrooms
            + self.coefs["furnished"] * float(furnished)
            + self.coefs["quarters_since_2022"] * quarters_since_2022
            + self.coefs.get(f"city_{city}", 0.0)
            + self.coefs.get(f"property_type_{property_type}", 0.0)
        )
        return float(np.exp(log_price))

    def effects(self) -> dict[str, float]:
        c = self.coefs
        return {
            "area_elasticity": float(c["log_area"]),
            "per_year_of_age": float(np.expm1(c["age_years"])),
            "per_bedroom": float(np.expm1(c["bedrooms"])),
            "furnished": float(np.expm1(c["furnished"])),
            "per_year_market_trend": float(np.expm1(c["quarters_since_2022"] * 4)),
        }

    def city_effects(self) -> pd.Series:
        """Same home, priced relative to the baseline city."""
        s = np.expm1(self.coefs.filter(like="city_")).rename(lambda k: k.replace("city_", ""))
        return pd.concat([s, pd.Series({self.baseline_city: 0.0})]).sort_values()

    def type_effects(self) -> pd.Series:
        s = np.expm1(self.coefs.filter(like="property_type_")).rename(lambda k: k.replace("property_type_", ""))
        return pd.concat([s, pd.Series({self.baseline_type: 0.0})]).sort_values()


def fit_hedonic(homes: pd.DataFrame, seed: int = 42, test_size: float = 0.2) -> HedonicModel:
    X, y = design_matrix(homes)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=test_size, random_state=seed)
    reg = LinearRegression().fit(X_train, y_train)
    pred = reg.predict(X_test)
    return HedonicModel(
        intercept=float(reg.intercept_),
        coefs=pd.Series(reg.coef_, index=X.columns),
        r2=float(r2_score(y_test, pred)),
        median_abs_error=float(np.median(np.abs(np.exp(pred) / np.exp(y_test) - 1))),
        n_train=len(X_train),
        n_test=len(X_test),
        cities=sorted(homes["city"].unique()),
        types=[t for t in HOME_TYPES if t in set(homes["property_type"])],
    )


# ---------------------------------------------------------------- the story


@dataclass
class Findings:
    """Every headline number, computed once and shared by the insights text, notebook and site."""

    city_prices: pd.DataFrame
    growth: pd.DataFrame
    riyadh_districts: pd.DataFrame
    area_per_million: pd.Series
    ages: pd.DataFrame
    furnished: float
    elasticity: pd.Series
    model: HedonicModel

    @property
    def growth_others_median(self) -> float:
        return float(self.growth.drop("Riyadh")["change"].median())

    def insights(self) -> list[str]:
        cp, apm = self.city_prices["median"], self.area_per_million
        top_d, low_d = self.riyadh_districts["median"].idxmax(), self.riyadh_districts["median"].idxmin()
        new_vs_mid = self.ages["relative"].iloc[0] / self.ages["relative"].iloc[2] - 1
        e = self.model.effects()
        return [
            f"Riyadh is the most expensive market, at a median of SAR {cp['Riyadh']:,.0f}/m² for homes: "
            f"{cp['Riyadh'] / cp.min():.1f}× the cheapest city, {cp.idxmin()}.",
            f"Riyadh is pulling away: prices there rose {self.growth.loc['Riyadh', 'change']:+.0%} between 2022 and 2024, "
            f"against a median of {self.growth_others_median:+.0%} for the other cities.",
            f"District matters as much as city: inside Riyadh, {top_d} is {district_spread(self.riyadh_districts):.1f}× "
            f"pricier per m² than {low_d}.",
            f"SAR 1M buys about {apm['Riyadh']:.0f} m² of apartment in Riyadh but {apm.max():.0f} m² in {apm.idxmax()}.",
            f"New builds list about {new_vs_mid:.0%} above 6–10-year-old homes, and furnished apartments "
            f"{self.furnished:.0%} higher per m².",
            f"Buyers pay for floor area, not room count: with size held constant an extra bedroom adds "
            f"{e['per_bedroom']:+.1%}, and 10% more area costs about {e['area_elasticity'] * 10:.0f}% more.",
            f"A simple hedonic model explains {self.model.r2:.0%} of the variation in log price on held-out listings, "
            f"with a median error of {self.model.median_abs_error:.0%}.",
        ]


def compute_findings(data: Cleaned) -> Findings:
    clean, homes = data.clean, data.homes
    return Findings(
        city_prices=price_distribution(homes),
        growth=yearly_change(homes),
        riyadh_districts=district_table(homes, "Riyadh"),
        area_per_million=area_for_budget(clean),
        ages=age_effect(homes),
        furnished=furnished_premium(homes),
        elasticity=area_elasticity(homes),
        model=fit_hedonic(homes),
    )
