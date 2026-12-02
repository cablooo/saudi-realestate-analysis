"""The generator is reproducible and the committed CSV really contains the mess the notebook cleans."""

import pandas as pd

from cleaning import DATA_PATH
from generate_dataset import generate


def test_generator_is_deterministic():
    a, b = generate(n=300, seed=1), generate(n=300, seed=1)
    pd.testing.assert_frame_equal(a, b)
    assert not generate(n=300, seed=2).equals(a)


def test_committed_csv_matches_the_generator():
    fresh = generate().to_csv(index=False, lineterminator="\n")
    assert fresh.splitlines() == DATA_PATH.read_text(encoding="utf-8").splitlines()


def test_raw_data_has_the_injected_problems(raw):
    assert len(raw) == 5045
    assert raw.duplicated().sum() == 45
    assert raw["city"].nunique() > 9  # inconsistent spellings
    assert {"riyadh", "RIYADH", "Jiddah", "Mecca", "Al-Khobar"} <= set(raw["city"])
    assert raw["district"].isna().any() and raw["age_years"].isna().any()
    assert (raw["area_sqm"] < 40).sum() == 8  # areas typed into the wrong field
