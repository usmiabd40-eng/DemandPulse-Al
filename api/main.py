"""Local FastAPI service for the EABC DemandPulse prototype."""
from pathlib import Path
from threading import Lock
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "eabc_5_seasons_sales.csv"
PRED = ROOT / "artifacts" / "season5_predictions.csv"
app = FastAPI(title="EABC DemandPulse API", version="0.1.0",
              description="Synthetic demonstration API; not official EABC data.")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
bookings = []
lock = Lock()

class Prebook(BaseModel):
    woreda: str
    sku_code: str
    quintals: float = Field(gt=0, le=100000)
    cooperative_name: str = Field(default="Demo cooperative", max_length=120)
    language: str = Field(default="en", pattern="^(en|om|am)$")

@app.get("/api/health")
def health():
    return {"status": "ok", "data_status": "SYNTHETIC_DEMONSTRATION"}

@app.get("/api/forecast")
def forecast():
    if not DATA.exists():
        raise HTTPException(503, "Dataset not generated. Run python data/generate_dataset.py.")
    if PRED.exists():
        df = pd.read_csv(PRED)
        grouped = df.groupby(["woreda", "region"], as_index=False).agg(
            forecast_quintals=("ai_forecast_quintals", "sum"),
            lower_quintals=("prediction_lower_90", "sum"),
            upper_quintals=("prediction_upper_90", "sum"),
            traditional_quintals=("traditional_plan_quintals", "sum"),
            actual_quintals=("actual_quintals", "sum"))
    else:
        df = pd.read_csv(DATA)
        df = df[df.year == 2026]
        grouped = df.groupby(["woreda", "region"], as_index=False).agg(
            forecast_quintals=("planned_allocation_quintals", "sum"),
            lower_quintals=("planned_allocation_quintals", "sum"),
            upper_quintals=("planned_allocation_quintals", "sum"),
            traditional_quintals=("planned_allocation_quintals", "sum"),
            actual_quintals=("actual_sales_quintals", "sum"))
    with lock:
        for b in bookings:
            grouped.loc[grouped.woreda == b["woreda"], "forecast_quintals"] += b["quintals"]
            grouped.loc[grouped.woreda == b["woreda"], "upper_quintals"] += b["quintals"]
    grouped["stockout_risk"] = grouped.apply(
        lambda r: "High" if r.forecast_quintals > r.traditional_quintals * 1.12
        else ("Medium" if r.forecast_quintals > r.traditional_quintals else "Low"), axis=1)
    return {"data_status": "SYNTHETIC_DEMONSTRATION", "season": "Season 5 / 2026",
            "forecast_method": "Trained model artifact" if PRED.exists() else "Baseline until model is trained",
            "woredas": grouped.round(2).to_dict(orient="records"),
            "bookings_count": len(bookings)}

@app.post("/api/prebook")
def prebook(payload: Prebook):
    with lock:
        bookings.append(payload.model_dump())
    return {"accepted": True, "data_status": "DEMO_BOOKING_NOT_OFFICIAL",
            "message": "Pre-booking added to this API process. Demo only.",
            "booking": payload.model_dump(), "bookings_count": len(bookings)}
