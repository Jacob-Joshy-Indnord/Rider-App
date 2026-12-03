# -----------------------------------------------------------------------------
# app/seed.py — fixed, idempotent seed data for routes, stops, shuttles and the
# daily departure timetable.
#
# Routes, stops and schedules come from this fixed data only. There is no
# admin UI or import, and route planning is out of scope. Four route
# directions exist: campus A to metro, metro to campus A, campus B to metro
# and metro to campus B. TIMETABLE lists the local wall-clock departure times
# for each route and shuttle. seed() materializes them as UTC departures for a
# given service date. It upserts by natural key, so re-running it never
# creates duplicates.
#
# Objects and functions:
#   - SHUTTLES, ROUTES, TIMETABLE: the fixed data.
#   - seed(session, service_date, tz): apply the data for one date.
#   - main(): CLI entry point (python -m app.seed [YYYY-MM-DD]); seeds today
#     in SERVICE_TZ.
# -----------------------------------------------------------------------------
import os
import sys
from datetime import date, datetime, time, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Departure, Route, Shuttle, Stop

SHUTTLES: dict[str, int] = {"SH-1": 12, "SH-2": 12, "SH-3": 12, "SH-4": 12}

ROUTES: dict[str, dict] = {
    "A-MET": {"name": "Campus A to Metro", "origin": "Campus A", "destination": "Metro Station",
              "stops": ["Campus A Main Gate", "Campus A North Lot", "Metro Station"]},
    "MET-A": {"name": "Metro to Campus A", "origin": "Metro Station", "destination": "Campus A",
              "stops": ["Metro Station", "Campus A North Lot", "Campus A Main Gate"]},
    "B-MET": {"name": "Campus B to Metro", "origin": "Campus B", "destination": "Metro Station",
              "stops": ["Campus B Reception", "Campus B Parking", "Metro Station"]},
    "MET-B": {"name": "Metro to Campus B", "origin": "Metro Station", "destination": "Campus B",
              "stops": ["Metro Station", "Campus B Parking", "Campus B Reception"]},
}

# route code -> [(local time, shuttle code)]
TIMETABLE: dict[str, list[tuple[time, str]]] = {
    "MET-A": [(time(7, 30), "SH-1"), (time(8, 15), "SH-1"), (time(9, 0), "SH-1")],
    "A-MET": [(time(16, 30), "SH-1"), (time(17, 15), "SH-1"), (time(18, 0), "SH-1")],
    "MET-B": [(time(7, 45), "SH-2"), (time(8, 30), "SH-2"), (time(9, 15), "SH-2")],
    "B-MET": [(time(16, 45), "SH-2"), (time(17, 30), "SH-2"), (time(18, 15), "SH-2")],
}


def _get_or_create(session: Session, model, defaults: dict | None = None, **keys):
    obj = session.scalar(select(model).filter_by(**keys))
    if obj is None:
        obj = model(**keys, **(defaults or {}))
        session.add(obj)
        session.flush()
    return obj


def seed(session: Session, service_date: date, tz: ZoneInfo) -> None:
    shuttles = {
        code: _get_or_create(session, Shuttle, {"seat_count": seats}, code=code)
        for code, seats in SHUTTLES.items()
    }
    for code, spec in ROUTES.items():
        route = _get_or_create(
            session, Route,
            {"name": spec["name"], "origin": spec["origin"], "destination": spec["destination"]},
            code=code,
        )
        for seq, stop_name in enumerate(spec["stops"], start=1):
            _get_or_create(session, Stop, {"name": stop_name}, route_id=route.id, sequence=seq)
        for local_time, shuttle_code in TIMETABLE[code]:
            scheduled = datetime.combine(service_date, local_time, tzinfo=tz).astimezone(timezone.utc)
            _get_or_create(
                session, Departure, {"shuttle_id": shuttles[shuttle_code].id},
                route_id=route.id, scheduled_at=scheduled,
            )
    session.commit()


def main() -> None:
    from app.db import SessionLocal, init_db

    tz = ZoneInfo(os.getenv("SERVICE_TZ", "UTC"))
    service_date = date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else datetime.now(tz).date()
    init_db()
    with SessionLocal() as session:
        seed(session, service_date, tz)


if __name__ == "__main__":
    main()
