# -----------------------------------------------------------------------------
# app/repository.py - read-only data access for routes, stops and departures.
#
# This module turns rows from the SQLite/PostgreSQL schema in app.db into
# small immutable dataclasses that the API layer maps to response models. It
# contains no business rules: it only reads routes with their ordered stops,
# departures for a service date, a single departure, and the number of
# confirmed seats per departure (used to show seats remaining).
#
# Classes and functions:
#   - Stop, Route, Departure: frozen dataclasses for query results.
#   - get_departure(conn, departure_id)
#   - get_route(conn, route_id)
#   - list_routes(conn)
#   - list_departures_for_date(conn, service_date)
#   - list_departures_for_route(conn, route_id, service_date)
#   - confirmed_seat_counts(conn, departure_ids)
# -----------------------------------------------------------------------------
"""Read access to routes, stops and departures."""
import datetime as dt
import sqlite3
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Stop:
    id: int
    code: str
    name: str
    position: int


@dataclass(frozen=True)
class Route:
    id: int
    code: str
    name: str
    stops: list[Stop] = field(default_factory=list)


@dataclass(frozen=True)
class Departure:
    id: int
    route_id: int
    route_code: str
    shuttle_id: int
    shuttle_code: str
    scheduled_at: dt.datetime
    seat_count: int


_DEPARTURE_SQL = """
SELECT d.id, d.route_id, r.code AS route_code, d.shuttle_id, s.code AS shuttle_code,
       d.scheduled_at, d.seat_count
FROM departures d
JOIN routes r ON r.id = d.route_id
JOIN shuttles s ON s.id = d.shuttle_id
"""


def _departure(row) -> Departure:
    return Departure(
        id=row["id"], route_id=row["route_id"], route_code=row["route_code"],
        shuttle_id=row["shuttle_id"], shuttle_code=row["shuttle_code"],
        scheduled_at=dt.datetime.fromisoformat(row["scheduled_at"]),
        seat_count=row["seat_count"])


def get_departure(conn: sqlite3.Connection, departure_id: int) -> Departure | None:
    row = conn.execute(_DEPARTURE_SQL + " WHERE d.id = ?", (departure_id,)).fetchone()
    return _departure(row) if row else None


def list_routes(conn: sqlite3.Connection) -> list[Route]:
    rows = conn.execute(
        "SELECT r.id AS route_id, r.code AS route_code, r.name AS route_name, "
        "       s.id, s.code, s.name, rs.position "
        "FROM routes r JOIN route_stops rs ON rs.route_id = r.id "
        "JOIN stops s ON s.id = rs.stop_id ORDER BY r.code, rs.position").fetchall()
    routes: dict[int, Route] = {}
    for row in rows:
        route = routes.setdefault(
            row["route_id"], Route(row["route_id"], row["route_code"], row["route_name"]))
        route.stops.append(Stop(row["id"], row["code"], row["name"], row["position"]))
    return list(routes.values())


def get_route(conn: sqlite3.Connection, route_id: int) -> Route | None:
    return next((r for r in list_routes(conn) if r.id == route_id), None)


def list_departures_for_date(conn: sqlite3.Connection, service_date: dt.date) -> list[Departure]:
    rows = conn.execute(
        _DEPARTURE_SQL + " WHERE d.service_date = ? ORDER BY d.route_id, d.scheduled_at",
        (service_date.isoformat(),)).fetchall()
    return [_departure(r) for r in rows]


def list_departures_for_route(conn: sqlite3.Connection, route_id: int,
                              service_date: dt.date) -> list[Departure]:
    return [d for d in list_departures_for_date(conn, service_date) if d.route_id == route_id]


def confirmed_seat_counts(conn: sqlite3.Connection, departure_ids: list[int]) -> dict[int, int]:
    """Confirmed bookings per departure id (departures without any are omitted)."""
    if not departure_ids:
        return {}
    marks = ",".join("?" * len(departure_ids))
    rows = conn.execute(
        f"SELECT departure_id, COUNT(*) AS n FROM bookings "
        f"WHERE status = 'CONFIRMED' AND departure_id IN ({marks}) GROUP BY departure_id",
        departure_ids).fetchall()
    return {r["departure_id"]: r["n"] for r in rows}
