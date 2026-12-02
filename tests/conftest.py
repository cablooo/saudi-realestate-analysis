import pytest

from analysis import Findings, compute_findings
from cleaning import Cleaned, clean_listings, load_raw


@pytest.fixture(scope="session")
def raw():
    return load_raw()


@pytest.fixture(scope="session")
def cleaned(raw) -> Cleaned:
    return clean_listings(raw)


@pytest.fixture(scope="session")
def findings(cleaned) -> Findings:
    return compute_findings(cleaned)
