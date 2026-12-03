# -----------------------------------------------------------------------------
# app/models.py — SQLAlchemy ORM data model for routes, stops and departures.
#
# This module defines the read-mostly schedule data the rider app browses.
# A Route is one direction of a fixed line, e.g. campus A to the metro. Each
# route has Stops in travel order (unique per route and sequence). A Shuttle
# is a vehicle with a fixed seat count. A Departure is one scheduled run of a
# route by a shuttle at a UTC instant (unique per route and time, so
# re-seeding cannot duplicate it). No personal data is stored here.
#
# Classes and helpers:
#   - Route: code, name, origin, destination; stops and departures relations.
#   - Stop: route_id, sequence, name.
#   - Shuttle: code, seat_count (CHECK > 0).
#   - Departure: route_id, shuttle_id, scheduled_at; seat_count property and
#     scheduled_at_utc property (normalizes naive values to UTC).
# -----------------------------------------------------------------------------
from datetime import datetime, timezone

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Route(Base):
    __tablename__ = "routes"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(32), unique=True)
    name: Mapped[str] = mapped_column(String(120))
    origin: Mapped[str] = mapped_column(String(120))
    destination: Mapped[str] = mapped_column(String(120))

    stops: Mapped[list["Stop"]] = relationship(
        back_populates="route", order_by="Stop.sequence"
    )
    departures: Mapped[list["Departure"]] = relationship(back_populates="route")


class Stop(Base):
    __tablename__ = "stops"
    __table_args__ = (UniqueConstraint("route_id", "sequence"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    route_id: Mapped[int] = mapped_column(ForeignKey("routes.id"), index=True)
    sequence: Mapped[int]
    name: Mapped[str] = mapped_column(String(120))

    route: Mapped[Route] = relationship(back_populates="stops")


class Shuttle(Base):
    __tablename__ = "shuttles"
    __table_args__ = (CheckConstraint("seat_count > 0", name="ck_shuttle_seats"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(32), unique=True)
    seat_count: Mapped[int]


class Departure(Base):
    __tablename__ = "departures"
    __table_args__ = (UniqueConstraint("route_id", "scheduled_at"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    route_id: Mapped[int] = mapped_column(ForeignKey("routes.id"), index=True)
    shuttle_id: Mapped[int] = mapped_column(ForeignKey("shuttles.id"))
    # Stored as UTC; timestamptz on PostgreSQL.
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)

    route: Mapped[Route] = relationship(back_populates="departures")
    shuttle: Mapped[Shuttle] = relationship()

    @property
    def seat_count(self) -> int:
        return self.shuttle.seat_count

    @property
    def scheduled_at_utc(self) -> datetime:
        # SQLite drops tzinfo; values are always written as UTC.
        ts = self.scheduled_at
        return ts.replace(tzinfo=timezone.utc) if ts.tzinfo is None else ts.astimezone(timezone.utc)
