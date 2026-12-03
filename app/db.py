# -----------------------------------------------------------------------------
# app/db.py — database wiring for the Rider App backend.
#
# This module creates the SQLAlchemy engine from the DATABASE_URL environment
# variable. In deployment that is a PostgreSQL URL, e.g.
# postgresql+psycopg://user:pass@host/db. When the variable is unset it falls
# back to a local SQLite file for development. It exposes the declarative
# Base that every ORM model inherits, plus a session factory. Tests override
# get_session to point at an isolated in-memory database.
#
# Objects and functions:
#   - DATABASE_URL: the resolved connection string.
#   - engine / SessionLocal: the process-wide engine and session factory.
#   - Base: the SQLAlchemy DeclarativeBase for all models.
#   - get_session(): FastAPI dependency that yields a Session per request and
#     closes it afterwards.
#   - init_db(): creates all tables (used for local runs before migrations
#     exist).
# -----------------------------------------------------------------------------
import os
from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./rider_app.db")

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_session() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session


def init_db() -> None:
    from app import models  # noqa: F401  (register models on Base.metadata)

    Base.metadata.create_all(engine)
