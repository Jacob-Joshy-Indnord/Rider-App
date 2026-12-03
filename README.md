# Rider-App

## Backend (FastAPI)

```
pip install -r requirements.txt
python -m pytest
SERVICE_TZ=Europe/Oslo python -m app.seed                  # schema + idempotent fixed seed
SERVICE_TZ=Europe/Oslo uvicorn app.main:app --host 0.0.0.0 --port 8080
```

Settings: `RIDER_DB_PATH` (SQLite file, default `rider.db`), `SERVICE_TZ` (defines "today",
default `UTC`), `SEED_DAYS` (days of departures to materialise, default 7).

Endpoints (OpenAPI at `/docs`):
- `GET /api/v1/departures/today` — routes with ordered stops and only today's departures
- `GET /routes` — fixed routes with ordered stops
- `GET /departures?route_id=` — today's departures with `seats_remaining` (404 for unknown route)
- `GET /catalog` — routes nesting stops and today's departures with `seats_remaining`
- `POST /api/v1/bookings` — book one seat (`X-Rider-Id` header); Confirmed or Waitlisted
