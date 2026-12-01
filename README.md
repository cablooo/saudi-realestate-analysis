# Saudi residential property prices: an exploratory analysis

An end-to-end data analysis in **Python and pandas** of about 5,000 residential property listings across nine Saudi cities (2022–2024). It covers data cleaning, exploratory analysis, trend indexing and a hedonic regression model, all in one reproducible Jupyter notebook.

**Read the rendered notebook:** https://cablooo.github.io/saudi-realestate-analysis/
**Notebook source:** [`notebooks/analysis.ipynb`](notebooks/analysis.ipynb)

> **About the data.** The dataset is **synthetic**, produced by [`src/generate_dataset.py`](src/generate_dataset.py) with a fixed seed. It is calibrated to the rough price levels and growth trends in public 2022–2024 market summaries (Riyadh leading, coastal and holy cities next, regional cities cheapest), but it is **not** real transaction data. The generator also injects the problems a scraped dataset has, so the cleaning steps are genuine work: duplicate listings, 20+ spellings of the nine city names, missing values and data-entry errors.

## Key insights

| # | Insight |
| --- | --- |
| 1 | **Riyadh is the most expensive market**, at a median of **SAR 4,819/m²** for homes. That is **2.2×** the cheapest city, Buraidah. |
| 2 | **Riyadh is pulling away.** Prices there rose **+16%** between 2022 and 2024, against a median of **+5%** for the other cities. |
| 3 | **District matters as much as city.** Inside Riyadh, Hittin is **2.3×** pricier per m² than Al Shifa, and the northern districts lead. |
| 4 | **SAR 1M buys 174 m²** of apartment in Riyadh but **423 m²** in Buraidah. |
| 5 | **New builds list ~11% above** 6–10-year-old homes, and value fades about **1% per year** of age. Furnished apartments list **~8% higher** per m². |
| 6 | **Buyers pay for floor area, not room count.** Once size is controlled for, an extra bedroom adds under 1%. A 10% larger flat costs only ~9% more. |
| 7 | A simple **hedonic regression explains 83%** of the variation in log price on held-out data, with a median error of **15%**. |

## Charts

| | |
| --- | --- |
| ![Price per m² by city](charts/02_price_per_sqm_by_city.png) | ![Indexed price trend](charts/05_price_trend_indexed.png) |
| ![City × type heatmap](charts/03_city_type_heatmap.png) | ![Riyadh districts](charts/04_riyadh_districts.png) |
| ![What SAR 1M buys](charts/08_what_1m_buys.png) | ![Age effect](charts/07_age_effect.png) |

## What the notebook covers

1. **Load and inspect:** dtypes, missing-value profile, value counts that expose the messy city names.
2. **Cleaning:**
   - drop exact duplicates
   - normalise city spellings with an alias map
   - impute missing bathrooms and age only where meaningful (land has neither)
   - flag outliers *within each property type* using a 3×IQR rule on log price per m², plus a hard rule for impossible areas. This catches price typos with an extra zero and areas typed into the wrong field.
3. **Market overview:** listing volume and property-type mix per city.
4. **Price per m²:** distributions by city (box plot) and a city × type heatmap.
5. **Riyadh districts:** median price per m² for 17 districts, with sample sizes.
6. **Trends:** quarterly medians indexed to 2022 Q1 = 100, plus a 2022 → 2024 change table.
7. **Drivers:**
   - size: log–log elasticity per city
   - age and furnishing: prices normalised against each city × type median so the comparison is like for like
8. **Hedonic model:** `LinearRegression` on log price with city and type dummies, log area, age, bedrooms, furnishing and a time trend. Coefficients are converted to percentage effects.
9. **Insights and caveats:** computed directly from the analysis variables, so the text can't drift from the numbers.

## Tech stack

Python 3.11+ · pandas · NumPy · Matplotlib · scikit-learn · Jupyter / nbconvert

Charts follow a consistent house style ([`src/plot_style.py`](src/plot_style.py)):
- headline titles with an explanatory subtitle
- a colour-blind-safe palette, with at most three highlighted series and the rest in grey
- a single-hue sequential ramp for magnitudes
- direct labels instead of legends wherever possible

## Run it yourself

```bash
git clone https://github.com/cablooo/saudi-realestate-analysis.git
cd saudi-realestate-analysis
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

python src/generate_dataset.py          # (re)creates data/saudi_property_listings.csv
jupyter lab notebooks/analysis.ipynb    # or: jupyter nbconvert --execute --to notebook --inplace notebooks/analysis.ipynb
```

Running the notebook rewrites the PNGs in `charts/`. To rebuild the HTML page:

```bash
jupyter nbconvert --to html --template lab notebooks/analysis.ipynb --output-dir docs --output index
```

## Project structure

```
saudi-realestate-analysis/
├── data/saudi_property_listings.csv   # generated dataset (5,045 rows incl. injected duplicates)
├── notebooks/analysis.ipynb           # the analysis, executed, with outputs
├── charts/                            # figures exported by the notebook
├── docs/index.html                    # rendered notebook (GitHub Pages)
└── src/
    ├── generate_dataset.py            # documented, seeded data generator
    └── plot_style.py                  # shared Matplotlib styling
```

## What I learned

- **Clean inside groups, not globally.** A SAR 20,000/m² *land* listing and a SAR 20,000/m² *apartment* mean different things, so flagging outliers per property type on a log scale caught real typos without discarding expensive-but-genuine homes.
- **Normalise before comparing.** Comparing raw age or furnishing effects mixes in city and type composition. Dividing by each city × type median first gave clean, like-for-like answers.
- **Index time series to compare markets with different price levels.** Setting 2022 Q1 = 100 puts Riyadh and Buraidah on one axis and makes relative growth obvious.
- **Logs make price models interpretable.** Regressing log price turns coefficients into percentage effects, and log area gives the price elasticity of size directly.
- **Generate the narrative from the numbers.** The insights cell builds its sentences from the computed variables, so re-running the notebook on new data can't leave stale claims behind.
- **Good charts state the takeaway.** Headline titles, direct labels and one highlight colour communicated more than legends and rainbow palettes.

## License

MIT. The data is synthetic and provided for learning purposes only.
