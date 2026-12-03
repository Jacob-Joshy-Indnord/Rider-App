# -----------------------------------------------------------------------------
# app/__init__.py - package marker for the Rider App backend service.
#
# The Rider App backend is a FastAPI service that serves the shuttle network
# (fixed routes with ordered stops, shuttles with fixed seat counts and the
# daily departure timetable) and the seat booking flow. Data lives in a
# portable SQL schema that runs on SQLite locally and maps to PostgreSQL in
# deployment.
#
# Modules:
#   - app.config: environment settings (RIDER_DB_PATH, SERVICE_TZ, SEED_DAYS).
#   - app.db: schema DDL, connections and transaction/lock helpers.
#   - app.seed: idempotent fixed seed data.
#   - app.repository: read queries.
#   - app.booking: booking limits and atomic seat allocation.
#   - app.schemas: API models.
#   - app.main: the FastAPI app and endpoints.
# This file defines no functions.
# -----------------------------------------------------------------------------
