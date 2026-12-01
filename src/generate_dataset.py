"""
Generate a realistic *synthetic* dataset of Saudi residential property listings.

The numbers are calibrated to the rough price levels and trends reported in public
market summaries for 2022-2024 (Riyadh leading growth, coastal and holy cities next,
smaller regional cities cheapest). They are NOT real transactions — the point is a
believable, messy dataset to practise a full analysis workflow on.

Real-world mess is injected on purpose so the notebook has cleaning work to do:
duplicated listings, inconsistent city spellings, missing values and data-entry outliers.

Usage:
    python src/generate_dataset.py            # writes data/saudi_property_listings.csv
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

SEED = 2024
N_LISTINGS = 5000
START, END = pd.Timestamp("2022-01-01"), pd.Timestamp("2024-12-31")
OUT = Path(__file__).resolve().parents[1] / "data" / "saudi_property_listings.csv"


@dataclass(frozen=True)
class City:
    name: str
    weight: float  # share of listings
    base_ppsqm: float  # apartment SAR/sqm at end-2024
    growth: float  # annual price growth 2022-2024
    land_factor: float  # land SAR/sqm relative to apartment SAR/sqm
    districts: dict[str, float]  # district -> price multiplier


CITIES = [
    City("Riyadh", 0.34, 6200, 0.09, 0.68, {
        "Hittin": 1.40, "Al Malqa": 1.35, "Al Aqiq": 1.30, "Al Narjis": 1.25, "Al Nakheel": 1.25,
        "Al Yasmin": 1.20, "Al Olaya": 1.20, "Al Sahafa": 1.15, "Qurtubah": 1.00, "Al Rawdah": 0.95,
        "Al Nahdah": 0.90, "Dhahrat Laban": 0.85, "Al Rimal": 0.80, "Al Suwaidi": 0.72,
        "Al Aziziyah": 0.70, "Badr": 0.68, "Al Shifa": 0.65,
    }),
    City("Jeddah", 0.20, 5200, 0.04, 0.55, {
        "Al Shati": 1.35, "Obhur Al Shamaliyah": 1.25, "Al Rawdah": 1.15, "Al Zahra": 1.10,
        "Al Salamah": 1.05, "Al Naeem": 1.00, "Al Marwah": 0.95, "Al Rehab": 0.92, "Al Safa": 0.85,
        "Al Samer": 0.80, "Al Hamdaniyah": 0.70,
    }),
    City("Dammam", 0.09, 3900, 0.03, 0.50, {
        "Al Shati": 1.20, "Al Faisaliyah": 1.00, "Al Nur": 0.95, "Al Mazruiyah": 0.92,
        "Al Muntazah": 0.88, "Al Shulah": 0.85,
    }),
    City("Khobar", 0.07, 4600, 0.035, 0.52, {
        "Al Khuzama": 1.20, "Al Ulaya": 1.15, "Al Hizam Al Akhdar": 1.05, "Al Rakah": 0.95, "Al Aqrabiyah": 0.90,
    }),
    City("Makkah", 0.09, 5600, 0.03, 0.55, {
        "Al Aziziyah": 1.25, "Al Awali": 1.10, "Al Shawqiyah": 1.00, "Al Naseem": 0.90, "Batha Quraish": 0.85,
    }),
    City("Madinah", 0.08, 4600, 0.03, 0.52, {
        "Qurban": 1.10, "Al Rabwah": 1.05, "Al Aziziyah": 1.00, "Al Khalidiyah": 0.95, "Shuran": 0.85,
    }),
    City("Abha", 0.04, 3200, 0.02, 0.45, {"Al Mansak": 1.05, "Al Mahalah": 1.00, "Al Wardatain": 0.95}),
    City("Tabuk", 0.04, 2800, 0.02, 0.45, {"Al Muruj": 1.05, "Al Faisaliyah": 1.00, "Al Rawdah": 0.95}),
    City("Buraidah", 0.05, 2600, 0.015, 0.45, {"Al Safra": 1.05, "Al Rayyan": 1.00, "Al Iskan": 0.95}),
]

# property type -> (share, SAR/sqm multiplier vs apartment, median area, area spread, bedroom range)
TYPES = {
    "Apartment": (0.36, 1.00, 140, 0.25, (2, 4)),
    "Floor": (0.15, 0.88, 220, 0.20, (3, 5)),
    "Townhouse": (0.10, 0.93, 270, 0.15, (4, 5)),
    "Villa": (0.24, 0.92, 400, 0.25, (4, 7)),
    "Land": (0.15, None, 600, 0.35, None),
}

# Messy spellings a real scrape would contain
CITY_VARIANTS = {
    "Riyadh": ["riyadh", "Riyadh ", "RIYADH", "Ar Riyadh"],
    "Jeddah": ["Jiddah", "jeddah", "Jeddah "],
    "Khobar": ["Al Khobar", "Al-Khobar"],
    "Makkah": ["Mecca", "Makkah Al Mukarramah"],
    "Madinah": ["Medina", "Al Madinah"],
    "Dammam": ["dammam"],
}


def generate(n: int = N_LISTINGS, seed: int = SEED) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    city_idx = rng.choice(len(CITIES), size=n, p=[c.weight for c in CITIES])
    type_names = list(TYPES)
    days = (END - START).days

    rows = []
    for i, ci in enumerate(city_idx):
        city = CITIES[ci]
        ptype = rng.choice(type_names, p=[t[0] for t in TYPES.values()])
        _, type_mult, area_med, area_sd, bed_range = TYPES[ptype]
        district = rng.choice(list(city.districts))
        date = START + pd.Timedelta(days=int(rng.integers(0, days + 1)))

        area = float(np.clip(rng.lognormal(np.log(area_med), area_sd), area_med * 0.45, area_med * 2.6))
        years_before_end = (END - date).days / 365.25
        ppsqm = city.base_ppsqm * city.districts[district] / (1 + city.growth) ** years_before_end
        # Size discount: larger units sell for less per m² (area elasticity of price ≈ 0.88)
        ppsqm *= (area / area_med) ** -0.12

        if ptype == "Land":
            ppsqm *= city.land_factor
            bedrooms = bathrooms = age = np.nan
            furnished = "No"
        else:
            ppsqm *= type_mult
            bedrooms = int(rng.integers(bed_range[0], bed_range[1] + 1))
            # Bigger homes have more rooms: nudge bedrooms by area
            bedrooms = int(np.clip(bedrooms + (area > area_med * 1.3) - (area < area_med * 0.75), 1, 8))
            bathrooms = int(np.clip(bedrooms + rng.integers(-1, 2), 1, 8))
            age = int(np.clip(rng.gamma(2.0, 4.0), 0, 35))
            ppsqm *= (1 - 0.011) ** age * (1.06 if age <= 1 else 1.0)  # depreciation + new-build premium
            furnished = "Yes" if ptype == "Apartment" and rng.random() < 0.25 else "No"
            if furnished == "Yes":
                ppsqm *= 1.06

        price = ppsqm * area * rng.lognormal(0, 0.12)
        price = round(price / 5000) * 5000  # listings use round numbers

        rows.append({
            "listing_id": f"SA-{100000 + i}",
            "listing_date": date.date().isoformat(),
            "city": city.name,
            "district": district,
            "property_type": ptype,
            "bedrooms": bedrooms,
            "bathrooms": bathrooms,
            "area_sqm": round(area),
            "age_years": age,
            "furnished": furnished,
            "price_sar": int(price),
        })

    df = pd.DataFrame(rows)
    return inject_mess(df, rng)


def inject_mess(df: pd.DataFrame, rng: np.random.Generator) -> pd.DataFrame:
    df = df.copy()
    n = len(df)

    # 1) Inconsistent city spellings (~3%)
    for canonical, variants in CITY_VARIANTS.items():
        idx = df.index[df["city"] == canonical]
        pick = rng.choice(idx, size=max(1, int(len(idx) * 0.03)), replace=False)
        df.loc[pick, "city"] = rng.choice(variants, size=len(pick))

    # 2) Missing values
    for col, share in [("bathrooms", 0.03), ("age_years", 0.04), ("district", 0.01)]:
        idx = rng.choice(n, size=int(n * share), replace=False)
        df.loc[idx, col] = np.nan

    # 3) Data-entry outliers: an extra zero on the price, area typed in the wrong field
    idx = rng.choice(n, size=12, replace=False)
    df.loc[idx, "price_sar"] = df.loc[idx, "price_sar"] * 10
    idx = rng.choice(n, size=8, replace=False)
    df.loc[idx, "area_sqm"] = rng.integers(8, 30, size=8)

    # 4) Re-posted listings: exact duplicates of existing rows
    dupes = df.sample(45, random_state=int(rng.integers(1_000_000)))
    df = pd.concat([df, dupes], ignore_index=True)

    return df.sample(frac=1, random_state=7).reset_index(drop=True)


if __name__ == "__main__":
    data = generate()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    data.to_csv(OUT, index=False)
    print(f"Wrote {len(data):,} rows to {OUT}")
