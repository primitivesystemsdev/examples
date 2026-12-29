"""A local Hermes command and one tool share the same two-report calculation."""

import json

from hermes_sdk import CliArgument, CliResult, Plugin, ToolError

from .pair import compare

plugin = Plugin()


@plugin.tool(summary="Compare one and two worker slots for two report requests")
def compare_report_slots(first_ms: int, second_ms: int, deadline_ms: int, gap_ms: int = 0):
    """Estimate whether two reports meet a per-request deadline in an empty FIFO queue.

    Supply the first and second run durations, one deadline measured from each
    arrival and the gap between arrivals (zero for simultaneous requests).
    Use only whole milliseconds from 1 to 86400000, or zero for the gap.
    Use synthetic or approved timings only. Both runs keep their original
    duration even in parallel. This estimate excludes startup, retries and I/O
    outside the timings. It neither submits work nor selects a provider.
    """
    try:
        return compare(first_ms, second_ms, deadline_ms, gap_ms)
    except ValueError as error:
        return ToolError(str(error))


@plugin.cli_command(
    "report-slots",
    "Compare one and two worker slots using whole milliseconds.",
    arguments=(
        CliArgument("first_ms", "First report duration", kind=int),
        CliArgument("second_ms", "Second report duration", kind=int),
        CliArgument("deadline_ms", "Time allowed from each arrival", kind=int),
        CliArgument("--gap-ms", "Delay before the second arrival", kind=int, default=0),
    ),
)
def report_slots(ctx, args):
    try:
        return json.dumps(compare(**args), indent=2)
    except ValueError as error:
        return CliResult(str(error), 2)
