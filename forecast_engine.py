"""Train on Seasons 1-4 and evaluate on held-out Season 5 (2026)."""
from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.impute import SimpleImputer
from sklearn.metrics import mean_absolute_error
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "eabc_5_seasons_sales.csv"
MODEL = ROOT / "artifacts" / "demand_model.joblib"
REPORT = ROOT / "artifacts" / "season5_evaluation.json"
FEATURES = ["woreda", "region", "season", "year", "sku_code",
            "rainfall_anomaly_index", "cooperative_prebook_quintals",
            "planned_allocation_quintals", "carryover_quintals", "stockout_days"]
CATEGORICAL = ["woreda", "region", "season", "sku_code"]
NUMERIC = [c for c in FEATURES if c not in CATEGORICAL]
TARGET = "actual_sales_quintals"

def safe_mape(y_true, y_pred):
    y_true, y_pred = np.asarray(y_true), np.asarray(y_pred)
    mask = y_true > 0.01
    return float(np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100) if mask.any() else None

def wape(y_true, y_pred):
    denom = np.abs(np.asarray(y_true)).sum()
    return float(np.abs(np.asarray(y_true) - np.asarray(y_pred)).sum() / denom * 100) if denom else None

def main():
    if not DATA.exists():
        raise FileNotFoundError(f"{DATA} not found. Run python data/generate_dataset.py first.")
    df = pd.read_csv(DATA)
    train = df[df.year <= 2025].copy()
    test = df[df.year == 2026].copy()
    if train.empty or test.empty:
        raise ValueError("Expected training years 2022-2025 and held-out evaluation year 2026.")

    prep = ColumnTransformer([
        ("cat", Pipeline([("impute", SimpleImputer(strategy="most_frequent")),
                          ("onehot", OneHotEncoder(handle_unknown="ignore"))]), CATEGORICAL),
        ("num", Pipeline([("impute", SimpleImputer(strategy="median"))]), NUMERIC),
    ])
    model = Pipeline([
        ("prep", prep),
        ("rf", RandomForestRegressor(n_estimators=350, min_samples_leaf=2,
                                     max_features=0.9, random_state=42, n_jobs=-1)),
    ])
    model.fit(train[FEATURES], train[TARGET])
    pred = np.maximum(0, model.predict(test[FEATURES]))
    actual = test[TARGET].to_numpy()
    # Empirical absolute-residual quantile gives a practical, approximate 90% interval.
    train_resid = np.abs(train[TARGET].to_numpy() - model.predict(train[FEATURES]))
    q90 = float(np.quantile(train_resid, 0.90))
    lower, upper = np.maximum(0, pred - q90), pred + q90

    # Traditional top-down baseline: planned allocation as the demand proxy.
    traditional = test["planned_allocation_quintals"].to_numpy()
    ai_mape = safe_mape(actual, pred)
    traditional_mape = safe_mape(actual, traditional)
    improvement = ((traditional_mape - ai_mape) / traditional_mape * 100
                   if ai_mape is not None and traditional_mape not in (None, 0) else None)

    result = test[["woreda", "region", "season", "year", "sku_code", "product_name"]].copy()
    result["actual_quintals"] = actual
    result["ai_forecast_quintals"] = pred.round(2)
    result["prediction_lower_90"] = lower.round(2)
    result["prediction_upper_90"] = upper.round(2)
    result["traditional_plan_quintals"] = traditional
    MODEL.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"pipeline": model, "features": FEATURES, "residual_q90": q90}, MODEL)
    result.to_csv(MODEL.parent / "season5_predictions.csv", index=False)
    report = {
        "data_status": "SYNTHETIC_DEMONSTRATION",
        "train_years": [2022, 2023, 2024, 2025],
        "test_year": 2026,
        "test_rows": int(len(test)),
        "ai_mape_percent": ai_mape,
        "traditional_mape_percent": traditional_mape,
        "mape_improvement_percent": improvement,
        "ai_wape_percent": wape(actual, pred),
        "traditional_wape_percent": wape(actual, traditional),
        "mae_quintals": float(mean_absolute_error(actual, pred)),
        "interval": "Approximate 90% empirical absolute-residual interval; not a calibrated guarantee.",
        "warning": "Synthetic data results are not evidence of EABC operational performance."
    }
    REPORT.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    print(f"Saved model: {MODEL}")

if __name__ == "__main__":
    main()
