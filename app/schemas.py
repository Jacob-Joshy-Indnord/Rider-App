# -----------------------------------------------------------------------------
# app/schemas.py - Pydantic request/response models (the OpenAPI contract).
#
# These models define the JSON shapes of the Rider App API. They cover the
# routes and stops catalogue, today's departures with fixed seat counts and
# seats remaining, and seat booking requests and results. They also include
# the structured error body returned when a booking is rejected. The API layer
# in app.main builds them from repository dataclasses; they hold no logic.
#
# Classes:
#   - StopOut, ShuttleOut, DepartureOut, RouteOut, TodaysDeparturesOut
#   - RouteSummaryOut (GET /routes), DepartureSeatsOut, DeparturesOut
#     (GET /departures), CatalogRouteOut, CatalogOut (GET /catalog)
#   - BookingIn, BookingOut, ErrorDetail, ErrorOut
# -----------------------------------------------------------------------------
"""Response models (OpenAPI contract) for the routes/departures API."""
import datetime as dt
from typing import Literal

from pydantic import BaseModel


class StopOut(BaseModel):
    id: int
    code: str
    name: str
    position: int


class ShuttleOut(BaseModel):
    id: int
    code: str


class DepartureOut(BaseModel):
    id: int
    route_id: int
    scheduled_at: dt.datetime
    seat_count: int
    shuttle: ShuttleOut


class RouteOut(BaseModel):
    id: int
    code: str
    name: str
    stops: list[StopOut]
    departures: list[DepartureOut]


class TodaysDeparturesOut(BaseModel):
    service_date: dt.date
    routes: list[RouteOut]


class RouteSummaryOut(BaseModel):
    id: int
    code: str
    name: str
    stops: list[StopOut]


class DepartureSeatsOut(DepartureOut):
    seats_remaining: int


class DeparturesOut(BaseModel):
    service_date: dt.date
    departures: list[DepartureSeatsOut]


class CatalogRouteOut(RouteSummaryOut):
    departures: list[DepartureSeatsOut]


class CatalogOut(BaseModel):
    service_date: dt.date
    routes: list[CatalogRouteOut]


class BookingIn(BaseModel):
    departure_id: int
    boarding_stop_id: int


class BookingOut(BaseModel):
    id: int
    departure_id: int
    boarding_stop_id: int
    status: Literal["CONFIRMED", "WAITLISTED", "CANCELLED"]
    waitlist_position: int | None
    created_at: dt.datetime


class ErrorDetail(BaseModel):
    code: str
    message: str


class ErrorOut(BaseModel):
    detail: ErrorDetail
