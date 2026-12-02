# Murabba: Saudi residential property prices, 2022–2024

An end-to-end data analysis of about 5,000 residential property listings across nine Saudi cities, published as an **interactive report**. It covers cleaning a messy dataset, exploratory analysis, trend indexing and a hedonic price model. Everything is done in **Python (pandas, scikit-learn)**, tested with **pytest**, written up in a **Jupyter notebook** and presented in a **React** site with hand-built charts and an in-browser price estimator.

**Interactive report:** https://cablooo.github.io/saudi-realestate-analysis/
**Rendered notebook:** https://cablooo.github.io/saudi-realestate-analysis/notebook.html · [source](notebooks/analysis.ipynb)

> **About the data.** The dataset is **synthetic**. It is produced by [`src/generate_dataset.py`](src/generate_dataset.py) with a fixed seed, and a test checks that the committed CSV matches the generator. It is calibrated to the rough price levels and growth trends in public 2022–2024 market summaries (Riyadh leading, coastal and holy cities next, regional cities cheapest), but it is **not** real transaction data. The generator also builds in the problems of a scraped dataset (duplicate listings, 23 spellings of nine city names, missing values and data-entry errors), so the cleaning is genuine work.

![Report overview](docs/screenshots/overview.png)

## Key insights

| # | Insight |
| --- | --- |
| 1 | **Riyadh is the most expensive market**, at a median of **SAR 4,819/m²** for homes. That is **2.2×** the cheapest city, Buraidah. |
| 2 | **Riyadh is pulling away.** Prices there rose **+16%** between 2022 and 2024, against a median of **+5%** for the other cities. |
| 3 | **District matters as much as city.** Inside Riyadh, Hittin is **2.3×** pricier per m² than Al Shifa, and the northern districts lead. |
| 4 | **City moves price far more than property type.** Apartment prices vary 2.3× between cities, while within any one city the four home types differ by less than 30%. |
| 5 | **SAR 1M buys 174 m²** of apartment in Riyadh but **423 m²** in Buraidah. |
| 6 | **New builds list ~11% above** 6–10-year-old homes, and furnished apartments list **~8% higher** per m². |
| 7 | **Buyers pay for floor area, not room count.** With size held constant, an extra bedroom adds under 1%, and 10% more area costs about 9% more. |
| 8 | A simple **hedonic regression explains 83%** of the variation in log price on held-out data, with a median error of **15%**. |

All insights except #4 are generated as text by `Findings.insights()` from the computed numbers, so they can't drift from the data. The notebook prints them and the report shows them.

## The interactive report

| Explore by city and district | Estimate a price |
| --- | --- |
| ![City and district charts](docs/screenshots/cities.png) | ![Price estimator](docs/screenshots/estimator.png) |

- **Cities and districts.**
  - A city × type heatmap.
  - Median and interquartile range per city, and district rankings for any city.
  - Filter by property type: all homes, apartment, floor, townhouse, villa or land.
- **Trends.**
  - Quarterly price index (2022 Q1 = 100) with a snapping crosshair; the tooltip lists every city.
  - 2022 → 2024 change by city.
- **Affordability.** A budget slider shows the floor area that budget buys in each city at 2024 prices, for any property type.
- **Drivers.** Age premium and discount, furnishing, size elasticity and bedroom effect.
- **Price estimator.**
  - Pick a city, type, area, age, bedrooms and furnishing. The browser evaluates the regression using the exported coefficients, with the same formula as the Python model (a test checks they agree).
  - It also prices the same home in every other city.
- **Method.**
  - The cleaning pipeline with counts at each step.
  - The spellings folded into each city, and examples of removed outliers.
  - The model card and caveats.

Charts follow a consistent house style:
- **Colour.** A colour-blind-safe palette validated in both light and dark mode, with fixed colours per city.
- **Marks.** Thin, with direct labels.
- **Interaction.** Hover and keyboard tooltips, plus a **table view** on every chart, so no value is reachable only by hovering.
- **Themes.** Light and dark mode.

![Trends](docs/screenshots/trends.png)

## How it fits together

```
data/saudi_property_listings.csv      ← src/generate_dataset.py (seeded, mess included)
        │
src/cleaning.py    clean_listings(): duplicates, city aliases, imputation, per-type outlier rule
src/analysis.py    distributions, district tables, trend index, drivers, hedonic model, insights
        │                         │
notebooks/analysis.ipynb          src/export_site_data.py → site/src/data/report.json (aggregates + coefficients)
  (narrative + matplotlib charts)          │
        │                         site/ (React + TypeScript + Vite) → GitHub Pages
src/render_notebook.py → site/public/notebook.html
```

The notebook and the site share the same tested functions, so their numbers always agree.

## Tech stack

| Layer | Tools |
| --- | --- |
| Analysis | Python 3.11+, pandas, NumPy, scikit-learn, Matplotlib, Jupyter / nbconvert |
| Tests | pytest (22 tests, warnings treated as errors) |
| Report site | React 19, TypeScript, Vite, Tailwind CSS v4, hand-built SVG charts, lucide-react |
| Deploy | gh-pages → GitHub Pages |

## Run it yourself

```bash
git clone https://github.com/cablooo/saudi-realestate-analysis.git
cd saudi-realestate-analysis
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

pytest                                    # 22 tests
python src/generate_dataset.py            # (re)creates the CSV (identical output, seeded)
jupyter nbconvert --execute --to notebook --inplace notebooks/analysis.ipynb   # re-run the notebook (rewrites charts/)
python src/export_site_data.py            # refresh the report's data file
python src/render_notebook.py             # refresh the notebook page in the report

cd site
npm install
npm run dev                               # http://localhost:5190
npm run build                             # static build in site/dist
```

### Tests

| File | What it checks |
| --- | --- |
| `test_dataset.py` | The generator is deterministic, the committed CSV matches it, and the injected problems are present |
| `test_cleaning.py` | City aliases; duplicates, imputation and the report counts; outliers are exactly the data-entry errors; the outlier rule works per property type; the input is not mutated |
| `test_analysis.py` | Distributions ordered and consistent, index starts at 100, growth and districts, relative prices, monotonic age effect, budget arithmetic, model quality and effect signs, manual `predict` equals scikit-learn, insights built from the numbers |
| `test_site_export.py` | Strict JSON (no NaN), structure, **the committed `report.json` is up to date**, and the browser's estimator formula matches the model |

## Project structure

```
saudi-realestate-analysis/
├── data/saudi_property_listings.csv   # generated dataset (5,045 rows incl. injected duplicates)
├── src/
│   ├── generate_dataset.py            # documented, seeded data generator
│   ├── cleaning.py                    # cleaning pipeline + CleaningReport
│   ├── analysis.py                    # analysis functions, HedonicModel, Findings
│   ├── export_site_data.py            # JSON export for the report site
│   ├── render_notebook.py             # notebook → HTML (with alt text) for the site
│   └── plot_style.py                  # shared Matplotlib styling
├── notebooks/analysis.ipynb           # the narrative analysis, executed
├── charts/                            # figures exported by the notebook
├── tests/                             # pytest suite
├── site/                              # React report (deployed to GitHub Pages)
└── docs/screenshots/                  # README images
```

## What I learned

- **Notebooks are for the story; modules are for the logic.** The first version kept all the logic in notebook cells, where none of it could be tested. Moving cleaning and analysis into modules made 22 tests possible and let the notebook and the website share one source of truth.
- **Test the claims, not just the code.** While building the report I computed the heatmap headline from the data instead of copying it from the notebook, and it showed the notebook's claim that "a Riyadh floor costs more per m² than a Jeddah apartment" was wrong (4,435 vs 4,593 SAR/m²). Generating text from numbers, and checking prose against data, catches that kind of error.
- **Clean inside groups, not globally.** A SAR 5,000/m² apartment is normal; a SAR 5,000/m² land plot is a typo. Flagging outliers per property type on a log scale caught real errors without discarding expensive but genuine homes.
- **Normalise before comparing.** Dividing by each city × type median gives like-for-like answers about age and furnishing. Indexing to 2022 Q1 = 100 puts markets with very different price levels on one axis.
- **Logs make price models readable.** Regressing log price turns coefficients into percentage effects, and log area gives the price elasticity of size directly. A model is also easy to ship: an intercept and sixteen coefficients run in the browser.
- **Make the deliverable checkable.** Every chart has a table view, the exported JSON is tested for freshness, and the browser formula is tested against scikit-learn's prediction, so the website can't silently disagree with the analysis.

## License

MIT. The data is synthetic and provided for learning purposes only.
