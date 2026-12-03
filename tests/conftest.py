# -----------------------------------------------------------------------------
# tests/conftest.py — shared pytest fixtures for the Rider App backend tests.
#
# This file builds an isolated test environment for every test that needs one.
# Each test gets its own in-memory SQLite database. The schema is created from
# the SQLAlchemy metadata and the FastAPI dependencies are overridden so that
# requests use that database and a fixed, controllable clock.
#
# Fixtures:
#   - session_factory: a sessionmaker bound to a fresh in-memory SQLite engine
#     with all tables created (StaticPool keeps the single connection alive).
#   - session: a SQLAlchemy Session from that factory, closed after the test.
#   - clock: a mutable holder of the "current time" that the API reads.
#   - client: a FastAPI TestClient with the get_session, get_now and
#     get_service_tz dependencies overridden (service timezone Europe/Oslo).
# -----------------------------------------------------------------------------
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db import Base, get_session
from app.main import app, get_now, get_service_tz


@pytest.fixture
def session_factory():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    yield sessionmaker(bind=engine, expire_on_commit=False)
    engine.dispose()


@pytest.fixture
def session(session_factory):
    with session_factory() as s:
        yield s


class Clock:
    """Mutable 'now' used by the API under test."""

    def __init__(self, now: datetime):
        self.now = now


@pytest.fixture
def clock():
    return Clock(datetime(2026, 12, 3, 9, 0, tzinfo=timezone.utc))


@pytest.fixture
def client(session_factory, clock):
    def _session():
        with session_factory() as s:
            yield s

    app.dependency_overrides[get_session] = _session
    app.dependency_overrides[get_now] = lambda: clock.now
    app.dependency_overrides[get_service_tz] = lambda: ZoneInfo("Europe/Oslo")
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
