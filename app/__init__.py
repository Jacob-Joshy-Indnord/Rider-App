# -----------------------------------------------------------------------------
# app/__init__.py — package marker for the Rider App backend service.
#
# The Rider App backend is a FastAPI service backed by SQLAlchemy. PostgreSQL
# is used in deployment (via DATABASE_URL) and SQLite in tests. This package
# holds the shuttle routes, stops, shuttles and departures data model, the
# idempotent seed for fixed schedule data, and the read-only HTTP API that
# serves today's departures to the rider app.
#
# Modules:
#   - app.db: engine/session setup, declarative Base and the get_session
#     dependency.
#   - app.models: Route, Stop, Shuttle and Departure ORM models.
#   - app.seed: fixed route/stop/shuttle/timetable data and seed().
#   - app.main: FastAPI application and GET /api/departures/today.
# This file defines no functions.
# -----------------------------------------------------------------------------
