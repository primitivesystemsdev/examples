"""A synthetic closed day. No web server, credentials or customer data."""

import asyncio
import json
import sqlite3
import sys
from pathlib import Path

from fastapi import HTTPException
from fastcrud import FastCRUD
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import URL, text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from handoff import ReportHandoff
from report_jobs.jobs import Conflict, Jobs


class Base(DeclarativeBase):
    pass


class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    shop: Mapped[int]
    day: Mapped[str]
    state: Mapped[str]
    cents: Mapped[int]


class PaidOrder(BaseModel):
    model_config = ConfigDict(strict=True)
    id: int
    cents: int = Field(gt=0)


class Sales(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    amounts: list[int] = Field(min_length=1, max_length=100)


orders = FastCRUD(Order)


async def paid_sales(session, shop, day):
    """Read a closed ledger in one transaction, ordered by unique order ID."""
    amounts = []
    while True:
        page = await orders.get_multi(
            session, shop=shop, day=day, state="paid",
            schema_to_select=PaidOrder, return_as_model=True,
            sort_columns="id", sort_orders="asc",
            offset=len(amounts), limit=2, return_total_count=False,
        )
        rows = page["data"]
        amounts.extend(row.cents for row in rows)
        if len(amounts) > 100:
            raise ValueError("More than 100 paid orders. Refusing a partial total.")
        if len(rows) < 2:
            break
    if not amounts:
        raise ValueError("No paid orders in this batch.")
    return Sales(amounts=amounts).model_dump()


# In an app, load this immutable approval from the server after checking access.
SHOP = 7
DAY = "2026-05-12"
KEY = "sales-" + DAY
REVISION = "575d6c9fd885599685bbe7efe7bebcf8c9b0d0a22a2883c8273059e418ecd26c"
APPROVED = {"amounts": [1250, 475, 800]}


def approved(shop, key, revision, batch):
    return (shop, key, revision, batch) == (SHOP, KEY, REVISION, APPROVED)


def ledger(path):
    return create_async_engine(URL.create("sqlite+aiosqlite", database=str(path)))


async def prepare_orders(path):
    engine = ledger(path)
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        async with AsyncSession(engine) as session:
            session.add_all([
                Order(id=5, shop=SHOP, day=DAY, state="paid", cents=800),
                Order(id=1, shop=SHOP, day=DAY, state="paid", cents=1250),
                Order(id=2, shop=8, day=DAY, state="paid", cents=9999),
                Order(id=3, shop=SHOP, day=DAY, state="paid", cents=475),
                Order(id=4, shop=SHOP, day=DAY, state="void", cents=1000),
                Order(id=6, shop=SHOP, day="2026-05-13", state="paid", cents=2000),
            ])
            await session.commit()
            # SQLite's legacy transaction mode can skip BEGIN on a SELECT.
            await session.execute(text("BEGIN"))
            return await paid_sales(session, SHOP, DAY)
    finally:
        await engine.dispose()


def run(action, directory):
    database = directory / "queue.sqlite"
    reports = ReportHandoff(database, approved, batch_model=Sales)
    if action == "save":
        directory.mkdir(mode=0o700)
        batch = asyncio.run(prepare_orders(directory / "orders.sqlite"))
        Jobs(database).init()
        return reports.submit(SHOP, KEY, REVISION, batch)
    if action == "work":
        Jobs(database).work_approved(SHOP, KEY, REVISION, APPROVED)
    elif action != "status":
        raise ValueError("Unknown action.")
    return reports.receipt(SHOP, KEY, REVISION, APPROVED)


if __name__ == "__main__":
    if sys.argv[1:] not in (["save"], ["status"], ["work"]):
        raise SystemExit("Use save, status or work.")
    try:
        response = run(sys.argv[1], Path.cwd() / "closed-day")
    except FileExistsError:
        raise SystemExit("Keep closed-day. Check status in the original folder.") from None
    except HTTPException as error:
        raise SystemExit(f"{error.status_code} {error.detail} Keep the original folder.") from None
    except (Conflict, RuntimeError, sqlite3.Error):
        raise SystemExit(
            "Cannot verify the worker or queue. Check status in the original folder before retrying."
        ) from None
    receipt = json.loads(response.body)
    print(response.status_code, receipt["id"], receipt["state"])
    if receipt["state"] == "succeeded":
        print(receipt["result"]["total"], "cents")
