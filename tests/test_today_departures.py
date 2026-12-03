# -----------------------------------------------------------------------------
# tests/test_today_departures.py — acceptance tests for the routes, stops and
# today's departures read API (task-hqaGeE8MFuI). Also covers the minimal model
# and seed it depends on (task-J685C8F43p0 scenarios).
#
# Scenario under test: "WHEN the client requests departures THEN only today's
# departures with their stops are returned". The tests seed fixed data for
# yesterday, today and tomorrow, then call GET /api/departures/today with a
# pinned clock. They check the date filter, the service-timezone day boundary,
# stop ordering, departure ordering, the seat counts and that seeding is
# idempotent.
#
# Test functions:
#   test_only_todays_departures_with_stops_are_returned
#   test_day_boundary_uses_service_timezone
#   test_all_routes_listed_even_without_departures_today
#   test_departure_has_shuttle_route_time_and_seat_count
#   test_seed_is_idempotent
#   test_endpoint_is_read_only
# -----------------------------------------------------------------------------
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import func, select

from app.models import Departure, Route, Shuttle, Stop
from app.seed import ROUTES, TIMETABLE, seed

OSLO = ZoneInfo("Europe/Oslo")
TODAY = date(2026, 12, 3)


def _seed_three_days(session):
    for d in (TODAY - timedelta(days=1), TODAY, TODAY + timedelta(days=1)):
        seed(session, d, OSLO)


def _parse(ts: str) -> datetime:
    return datetime.fromisoformat(ts)


def test_only_todays_departures_with_stops_are_returned(client, session, clock):
    _seed_three_days(session)
    clock.now = datetime(2026, 12, 3, 10, 0, tzinfo=OSLO)

    res = client.get("/api/departures/today")

    assert res.status_code == 200
    body = res.json()
    assert body["service_date"] == "2026-12-03"
    assert body["timezone"] == "Europe/Oslo"

    total = 0
    for route in body["routes"]:
        # Stops are present and in travel order.
        seqs = [s["sequence"] for s in route["stops"]]
        assert len(seqs) >= 2 and seqs == sorted(seqs)
        expected_names = [name for name in ROUTES[route["code"]]["stops"]]
        assert [s["name"] for s in route["stops"]] == expected_names

        # Every departure is on today's local date, in chronological order.
        times = [_parse(d["scheduled_at"]) for d in route["departures"]]
        assert all(t.astimezone(OSLO).date() == TODAY for t in times)
        assert times == sorted(times)
        assert len(times) == len(TIMETABLE[route["code"]])
        total += len(times)

    # Yesterday's and tomorrow's departures exist in the DB but are excluded.
    assert session.scalar(select(func.count(Departure.id))) == 3 * total


def test_day_boundary_uses_service_timezone(client, session, clock):
    seed(session, TODAY, OSLO)
    route = session.scalar(select(Route).where(Route.code == "A-MET"))
    shuttle = session.scalar(select(Shuttle).order_by(Shuttle.id))
    # 23:30 local on the previous day is 22:30 UTC on 2 Dec -> not today.
    late_yesterday = datetime(2026, 12, 2, 23, 30, tzinfo=OSLO)
    # 00:15 local today is 23:15 UTC on 2 Dec -> today.
    early_today = datetime(2026, 12, 3, 0, 15, tzinfo=OSLO)
    # 00:00 local tomorrow is the exclusive end of today.
    midnight_tomorrow = datetime(2026, 12, 4, 0, 0, tzinfo=OSLO)
    for ts in (late_yesterday, early_today, midnight_tomorrow):
        session.add(Departure(route_id=route.id, shuttle_id=shuttle.id,
                              scheduled_at=ts.astimezone(timezone.utc)))
    session.commit()
    clock.now = datetime(2026, 12, 3, 0, 5, tzinfo=OSLO)

    body = client.get("/api/departures/today").json()

    a_met = next(r for r in body["routes"] if r["code"] == "A-MET")
    times = [_parse(d["scheduled_at"]) for d in a_met["departures"]]
    assert early_today in times
    assert late_yesterday not in times
    assert midnight_tomorrow not in times


def test_all_routes_listed_even_without_departures_today(client, session, clock):
    seed(session, TODAY - timedelta(days=1), OSLO)
    clock.now = datetime(2026, 12, 3, 9, 0, tzinfo=OSLO)

    body = client.get("/api/departures/today").json()

    assert {r["code"] for r in body["routes"]} == {"A-MET", "MET-A", "B-MET", "MET-B"}
    assert all(r["departures"] == [] for r in body["routes"])
    assert all(len(r["stops"]) >= 2 for r in body["routes"])


def test_departure_has_shuttle_route_time_and_seat_count(client, session, clock):
    seed(session, TODAY, OSLO)
    clock.now = datetime(2026, 12, 3, 9, 0, tzinfo=OSLO)

    body = client.get("/api/departures/today").json()

    dep = body["routes"][0]["departures"][0]
    assert dep["id"] > 0
    assert dep["shuttle"]["code"]
    assert dep["seat_count"] == 12
    assert _parse(dep["scheduled_at"]).tzinfo is not None


def test_seed_is_idempotent(session):
    seed(session, TODAY, OSLO)
    counts = [session.scalar(select(func.count(m.id))) for m in (Route, Stop, Shuttle, Departure)]
    seed(session, TODAY, OSLO)
    assert [session.scalar(select(func.count(m.id))) for m in (Route, Stop, Shuttle, Departure)] == counts
    assert counts[0] == 4


def test_endpoint_is_read_only(client):
    assert client.post("/api/departures/today").status_code == 405
