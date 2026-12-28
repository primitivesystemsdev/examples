"""One application-selected invoice report per tool. No submission capability."""

import sqlite3
from collections.abc import Callable
from dataclasses import dataclass
from typing import Literal
from uuid import UUID

from atomic_agents import BaseIOSchema, BaseTool, BaseToolConfig
from first_worker.app_jobs.jobs import Jobs
from pydantic import ConfigDict, Field


@dataclass(frozen=True)
class Selection:
    owner: int | UUID
    key: str
    revision: str
    input_sha256: str
    share_answer: bool = False


class CheckReport(BaseIOSchema):
    """Check the selected invoice report once. Never infer a result from unavailable."""

    model_config = ConfigDict(extra="forbid")


class ReportStatus(BaseIOSchema):
    """Only a shared answer can establish a count or that no combination matched."""

    state: Literal["unavailable", "pending", "succeeded"]
    answer: Literal["no_match"] | int | None = Field(
        default=None, description="Minimum invoice count, no_match, or null if withheld or not ready."
    )


class InvoiceReportTool(BaseTool[CheckReport, ReportStatus]):
    def __init__(self, jobs: Jobs, select: Callable[[], Selection | None]):
        super().__init__(BaseToolConfig(title="check_invoice_report"))
        self.jobs = jobs
        self.select = select

    def run(self, params: CheckReport) -> ReportStatus:
        unavailable = ReportStatus(state="unavailable")
        try:
            selected = self.select()
            if selected is None:
                return unavailable
            row = self.jobs.read(selected.owner, selected.key)
            if (row is None or row["revision"] != selected.revision
                    or row["inputSha256"] != selected.input_sha256):
                return unavailable
            if row["state"] == "pending" or selected.share_answer is not True:
                return ReportStatus(state=row["state"])
            count = row["result"]["minimumInvoices"]
            if count is None:
                return ReportStatus(state="succeeded", answer="no_match")
            if type(count) is int and 1 <= count <= 100:
                return ReportStatus(state="succeeded", answer=count)
        except (sqlite3.Error, OSError, KeyError, TypeError, ValueError):
            # Keep storage errors and mismatches out of the conversation.
            return unavailable
        return unavailable
