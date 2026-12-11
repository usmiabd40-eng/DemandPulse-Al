"""Generate clearly-labelled synthetic EABC demonstration data.

Run: python data/generate_dataset.py
Output: data/eabc_5_seasons_sales.csv
"""
from pathlib import Path
import numpy as np
import pandas as pd

SEED = 20261211
ROOT = Path(__file__).resolve().parent
OUT = ROOT / "eabc_5_seasons_sales.csv"

WOREDAS = [
    ("Ada'a", "Oromia", 1.12, 0.05),
    ("Lume", "Oromia", 1.04, 0.02),
    ("Boset", "Oromia", 0.96, -0.04),
    ("Dugda", "Oromia", 0.91, -0.08),
    ("Debre Zeit", "Oromia", 1.10, 0.03),
    ("Shashamane", "Oromia", 1.08, 0.01),
    ("Adama Zuria", "Oromia", 1.15, -0.02),
    ("Hawassa Zuria", "Sidama", 1.02, 0.06),
    ("Bahir Dar Zuria", "Amhara", 1.13, 0.09),
    ("Gondar Zuria", "Amhara", 0.98, 0.04),
    ("Jimma", "Oromia", 1.07, 0.12),
    ("Nekemte", "Oromia", 1.00, 0.08),
]

PRODUCTS = [
    ("WHT-001", "Improved wheat seed - Kubsa", "wheat_seed", 1200),
    ("WHT-002", "Improved wheat seed - Lemu", "wheat_seed", 980),
    ("WHT-003", "Improved wheat seed - Danda'a", "wheat_seed", 760),
    ("MAZ-001", "Improved maize seed - BH-540", "maize_seed", 1100),
    ("MAZ-002", "Improved maize seed - BH-661", "maize_seed", 840),
    ("TEF-001", "Improved teff seed - Quncho", "teff_seed", 650),
    ("FRT-001", "NPS fertilizer", "fertilizer", 1850),
    ("FRT-002", "Urea fertilizer", "fertilizer", 1750),
]

def main():
    rng = np.random.default_rng(SEED)
    rows = []
    for year in range(2022, 2027):
        year_idx = year - 2022
        for season in ("Belg", "Meher"):
            season_factor = 0.76 if season == "Belg" else 1.18
            for woreda, region, woreda_factor, rain_bias in WOREDAS:
                rainfall = float(np.clip(rng.normal(rain_bias, 0.48), -1.5, 1.5))
                for sku, product, category, base in PRODUCTS:
                    trend = 1 + 0.025 * year_idx
                    category_factor = 1.0
                    if category == "wheat_seed" and season == "Meher":
                        category_factor = 1.18
                    elif category == "maize_seed" and season == "Belg":
                        category_factor = 1.22
                    elif category == "teff_seed":
                        category_factor = 0.90 if season == "Belg" else 1.08
                    elif category == "fertilizer":
                        category_factor = 1.05

                    demand = base * woreda_factor * season_factor * trend * category_factor
                    # Rainfall anomaly and modest random variation influence demand.
                    demand *= max(0.78, 1 - 0.075 * rainfall)
                    demand *= rng.normal(1.0, 0.075)
                    planned = max(0.0, demand * rng.normal(0.96, 0.12))
                    prebook = max(0.0, demand * rng.uniform(0.12, 0.38))
                    available = planned + rng.normal(0, demand * 0.06)
                    stockout_days = int(np.clip(round(max(0, demand - available) / max(demand, 1) * 28 + rng.normal(2, 2)), 0, 28))
                    sales = max(0.0, min(demand, available) * rng.normal(0.985, 0.035))
                    carryover = max(0.0, planned - sales) * rng.uniform(0.08, 0.42)
                    rows.append({
                        "woreda": woreda,
                        "region": region,
                        "season": season,
                        "year": year,
                        "sku_code": sku,
                        "product_name": product,
                        "planned_allocation_quintals": round(planned, 2),
                        "actual_sales_quintals": round(sales, 2),
                        "stockout_days": stockout_days,
                        "carryover_quintals": round(carryover, 2),
                        "rainfall_anomaly_index": round(rainfall, 3),
                        "cooperative_prebook_quintals": round(prebook, 2),
                        "data_status": "SYNTHETIC_DEMONSTRATION",
                    })
    df = pd.DataFrame(rows)
    df.to_csv(OUT, index=False)
    print(f"Created {len(df):,} synthetic rows: {OUT}")
    print("Years:", sorted(df.year.unique()))
    print("Woredas:", df.woreda.nunique(), "| Products:", df.sku_code.nunique())
    print("Seasons:", df.season.value_counts().to_dict())
    print("NOTICE: synthetic demonstration data, not official EABC records.")

if __name__ == "__main__":
    main()
