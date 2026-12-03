# -----------------------------------------------------------------------------
# app/main.py — FastAPI application exposing the read-only routes and today's
# departures API (task-hqaGeE8MFuI).
#
# GET /api/departures/today returns every fixed route with its ordered stops
# and only the departures scheduled on today's date. "Today" is the current
# date in the service timezone (SERVICE_TZ env var, default UTC). It is the
# half-open interval [local 00:00, next local 00:00), converted to UTC for the
# query. The response holds schedule data only, never personal data. The
# Pydantic schemas below define the OpenAPI contract.
#
# Functions and classes:
#   - get_now(), get_service_tz(): injectable clock and timezone dependencies.
#   - StopOut, ShuttleOut, DepartureOut, RouteOut, TodayDeparturesOut: response
#     schemas.
#   - today_bounds_utc(now, tz): computes the UTC window for the local day.
#   - list_today_departures(): the endpoint handler.
# -----------------------------------------------------------------------------
import os
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import Depends, FastAPI
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db import get_session
from app.models import Departure, Route

app = FastAPI(title="Rider App API", version="0.1.0")


def get_now() -> datetime:
    return datetime.now(timezone.utc)


def get_service_tz() -> ZoneInfo:
    return ZoneInfo(os.getenv("SERVICE_TZ", "UTC"))


class StopOut(BaseModel):
    id: int
    sequence: int
    name: str


class ShuttleOut(BaseModel):
    id: int
    code: str


class DepartureOut(BaseModel):
    id: int
    scheduled_at: datetime
    shuttle: ShuttleOut
    seat_count: int


class RouteOut(BaseModel):
    id: int
    code: str
    name: str
    origin: str
    destination: str
    stops: list[StopOut]
    departures: list[DepartureOut]


class TodayDeparturesOut(BaseModel):
    service_date: date
    timezone: str
    routes: list[RouteOut]


def today_bounds_utc(now: datetime, tz: ZoneInfo) -> tuple[date, datetime, datetime]:
    today = now.astimezone(tz).date()
    start = datetime.combine(today, time.min, tzinfo=tz).astimezone(timezone.utc)
    end = datetime.combine(today + timedelta(days=1), time.min, tzinfo=tz).astimezone(timezone.utc)
    return today, start, end


@app.get("/api/departures/today", response_model=TodayDeparturesOut)
def list_today_departures(
    session: Session = Depends(get_session),
    now: datetime = Depends(get_now),
    tz: ZoneInfo = Depends(get_service_tz),
) -> TodayDeparturesOut:
    today, start, end = today_bounds_utc(now, tz)

    routes = session.scalars(
        select(Route).options(selectinload(Route.stops)).order_by(Route.code)
    ).all()
    departures = session.scalars(
        select(Departure)
        .options(selectinload(Departure.shuttle))
        .where(Departure.scheduled_at >= start, Departure.scheduled_at < end)
        .order_by(Departure.scheduled_at, Departure.id)
    ).all()

    by_route: dict[int, list[DepartureOut]] = {r.id: [] for r in routes}
    for d in departures:
        by_route[d.route_id].append(DepartureOut(
            id=d.id,
            scheduled_at=d.scheduled_at_utc,
            shuttle=ShuttleOut(id=d.shuttle.id, code=d.shuttle.code),
            seat_count=d.seat_count,
        ))

    return TodayDeparturesOut(
        service_date=today,
        timezone=tz.key,
        routes=[
            RouteOut(
                id=r.id, code=r.code, name=r.name, origin=r.origin, destination=r.destination,
                stops=[StopOut(id=s.id, sequence=s.sequence, name=s.name) for s in r.stops],
                departures=by_route[r.id],
            )
            for r in routes
        ],
    )
