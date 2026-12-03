# Rider-App
## Backend (FastAPI)

```
pip install -r requirements.txt
pytest
SERVICE_TZ=Europe/Oslo python -m app.seed            # seed fixed routes + today's timetable (idempotent)
SERVICE_TZ=Europe/Oslo uvicorn app.main:app --host 0.0.0.0 --port 8080
```

- `GET /api/departures/today` — all routes with ordered stops and only today's departures
  (today = current date in `SERVICE_TZ`, default `UTC`). OpenAPI at `/docs`.
- `DATABASE_URL` selects the database (PostgreSQL in deployment, e.g.
  `postgresql+psycopg://user:pass@host/db`; defaults to local SQLite).
