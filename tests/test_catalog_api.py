# -----------------------------------------------------------------------------
# tests/test_catalog_api.py - tests for the catalogue endpoints GET /routes,
# GET /departures and GET /catalog.
#
# These endpoints came from the in-memory catalogue branch and now run on the
# database-backed repository (app.repository) shared with the booking flow.
# Each test gets a fresh in-memory SQLite database seeded for yesterday, today
# and tomorrow, plus an app with a pinned service date. The tests check: all
# four fixed routes with ordered, mirrored stops; only today's departures in
# time order; seats remaining derived from confirmed bookings (never
# negative, ignoring waitlisted ones); route filtering with 404 for unknown
# routes; and the OpenAPI documentation.
#
# Fixtures/helpers: conn, client, _book(conn, departure_id, n, status).
# Tests: one test_* function per behaviour listed above.
# -----------------------------------------------------------------------------
import datetime as dt

import pytest
from fastapi.testclient import TestClient

from app import db, seed
from app.main import create_app

TODAY = dt.date(2026, 10, 14)


@pytest.fixture
def conn():
    c = db.connect(":memory:")
    db.create_schema(c)
    seed.apply_seed(c, start_date=TODAY - dt.timedelta(days=1), days=3)
    yield c
    c.close()


@pytest.fixture
def client(conn):
    return TestClient(create_app(connection_factory=lambda: conn, today=lambda: TODAY))


def _book(conn, departure_id: int, n: int, status: str = "CONFIRMED") -> None:
    stop_id = conn.execute("SELECT id FROM stops LIMIT 1").fetchone()[0]
    first_pos = (conn.execute("SELECT COALESCE(MAX(waitlist_position), 0) FROM bookings "
                              "WHERE departure_id = ?", (departure_id,)).fetchone()[0])
    for i in range(n):
        pos = first_pos + i + 1 if status == "WAITLISTED" else None
        conn.execute(
            "INSERT INTO bookings (rider_id, departure_id, boarding_stop_id, status, "
            "waitlist_position, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (f"{status}-{departure_id}-{i}", departure_id, stop_id, status, pos,
             "2026-10-13T12:00:00+00:00"))


def test_lists_all_four_fixed_routes_with_ordered_stops(client):
    body = client.get("/routes").json()
    assert {r["code"] for r in body} == {"A-METRO", "METRO-A", "B-METRO", "METRO-B"}
    for route in body:
        stops = route["stops"]
        assert len(stops) >= 2
        assert [s["position"] for s in stops] == list(range(1, len(stops) + 1))
    by_code = {r["code"]: r for r in body}
    assert [s["code"] for s in by_code["METRO-A"]["stops"]] == \
        [s["code"] for s in reversed(by_code["A-METRO"]["stops"])]


def test_departures_only_today_cover_every_route_with_times_and_seats(client, conn):
    resp = client.get("/departures")
    assert resp.status_code == 200
    body = resp.json()
    assert body["service_date"] == TODAY.isoformat()
    route_ids = {r["id"] for r in client.get("/routes").json()}
    assert {d["route_id"] for d in body["departures"]} == route_ids
    expected = conn.execute("SELECT COUNT(*) FROM departures WHERE service_date = ?",
                            (TODAY.isoformat(),)).fetchone()[0]
    assert len(body["departures"]) == expected
    for d in body["departures"]:
        assert dt.datetime.fromisoformat(d["scheduled_at"]).date() == TODAY
        assert d["seat_count"] == 12
        assert d["seats_remaining"] == 12
    for rid in route_ids:
        times = [d["scheduled_at"] for d in body["departures"] if d["route_id"] == rid]
        assert times == sorted(times)


def test_seats_remaining_reflects_confirmed_bookings(client, conn):
    probe = client.get("/departures").json()["departures"]
    first, second = probe[0]["id"], probe[1]["id"]
    _book(conn, first, 5)
    _book(conn, first, 2, status="WAITLISTED")  # waitlisted riders do not hold seats
    _book(conn, second, 15)
    by_id = {d["id"]: d for d in client.get("/departures").json()["departures"]}
    assert by_id[first]["seats_remaining"] == 12 - 5
    assert by_id[second]["seats_remaining"] == 0  # never negative


def test_catalog_nests_stops_and_departures_per_route(client):
    body = client.get("/catalog").json()
    assert body["service_date"] == TODAY.isoformat()
    assert len(body["routes"]) == 4
    for route in body["routes"]:
        assert route["stops"] and route["departures"]
        assert all(d["route_id"] == route["id"] for d in route["departures"])
        assert all("seats_remaining" in d for d in route["departures"])


def test_filter_departures_by_route_and_unknown_route_404(client):
    rid = client.get("/routes").json()[0]["id"]
    deps = client.get("/departures", params={"route_id": rid}).json()["departures"]
    assert deps and all(d["route_id"] == rid for d in deps)
    assert client.get("/departures", params={"route_id": 999999}).status_code == 404


def test_openapi_documents_endpoints(client):
    paths = client.get("/openapi.json").json()["paths"]
    assert {"/routes", "/departures", "/catalog", "/api/v1/departures/today",
            "/api/v1/bookings"} <= set(paths)
