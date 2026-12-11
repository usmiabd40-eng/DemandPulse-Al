# EABC DemandPulse AI

A demonstration prototype for district-level agricultural input demand planning across 12 Ethiopian woredas.

## Important data notice
The included data generator creates **synthetic demonstration data**, not official EABC records. Do not present synthetic values as actual sales, allocations, or validated impact. Replace them with authorized, quality-checked EABC records before operational use.

## Repository
- `data/eabc_5_seasons_sales.csv`: committed 960-row synthetic sample dataset.
- `data/generate_dataset.py`: regenerates five annual seasons (2022–2026), each with Belg and Meher, across 12 woredas and eight input products.
- `forecast_engine.py`: trains a scikit-learn Random Forest using Seasons 1–4, evaluates on Season 5, calculates a residual-based 90% prediction interval and compares MAPE with the traditional allocation baseline.
- `api/main.py`: local FastAPI implementation exposing `GET /api/forecast` and `POST /api/prebook`.
- `cloudflare/worker.js`: Cloudflare Worker demonstration API and static dashboard handler.
- `public/index.html`: responsive HQ dashboard and cooperative pre-booking simulator.

## Generate data and train
```bash
python -m pip install -r requirements.txt
python data/generate_dataset.py
python forecast_engine.py
uvicorn api.main:app --reload
```
Open `http://127.0.0.1:8000/docs` for the local API.

## Dataset design
The generator produces 12 × 5 × 2 × 8 = 960 woreda-season-product observations. Season 1–4 (2022–2025) are the training window; Season 5 (2026) is held out for evaluation. The dataset includes planned allocation, actual sales, stockout days, carryover, rainfall anomaly and cooperative pre-bookings.

## Cloudflare
The dashboard is designed to run as a Cloudflare Worker with static assets. The Worker endpoint is `/api/forecast`. The Python FastAPI service is retained for reproducible model training and local evaluation; Python/scikit-learn does not execute natively in the Workers JavaScript runtime. The current edge endpoint is an explicitly-labelled heuristic demonstration, not a deployed scikit-learn inference model. The edge demonstration forecast is a transparent heuristic until a trained model artifact or separately hosted Python inference service is connected.

## Responsible pilot evaluation
Use a chronological holdout and compare AI forecasts with a documented traditional planning baseline. MAPE is undefined/unstable for zero actual demand; the engine reports MAPE only for non-zero actuals and also reports WAPE. Pilot targets are hypotheses, not achieved results. Validate against a control group and approved operational data.

## Scope exclusions
This prototype does not set input prices, construct regional warehouses, or change national reserve policy.

## Telegram webhook setup
The Worker exposes `POST /api/telegram`. Configure Worker secrets `TELEGRAM_WEBHOOK_SECRET` and `TELEGRAM_BOT_TOKEN` before registering the webhook with Telegram. Supported command format: `/book Woreda SKU QUINTALS` (for example, `/book Ada'a WHT-001 250`). Never commit bot tokens or webhook secrets. The prototype's in-memory booking state is temporary and must be replaced with D1 or Durable Objects before a real pilot.
