"""A Railtracks tool that checks the selected report without exporting it."""

import argparse
import json

from first_worker.app_jobs.jobs import Jobs
from invoice_package.__main__ import OWNER, PAYMENTS, invoice_count, receipts

UNCONFIRMED = '{"state": "unconfirmed"}'


def status_reader(authorize):
    """Recheck the caller's permission for the entire selection on every call."""

    def check_payment_export() -> str:
        """Check whether all payment checks are complete. Never submit or export."""
        try:
            selection = authorize()
            if selection is None:
                return UNCONFIRMED
            jobs, owner, payments = selection
            if not payments:
                return UNCONFIRMED
            finished = unmatched = 0
            for ref, batch, receipt in receipts(jobs, owner=owner, payments=payments):
                if receipt["state"] == "pending":
                    continue
                if invoice_count(ref, batch, receipt) is None:
                    unmatched += 1
                finished += 1
            total = len(payments)
            if finished < total:
                return json.dumps({"state": "pending", "finished": finished, "total": total})
            return json.dumps({"state": "ready", "total": total, "unmatched": unmatched})
        except (Exception, SystemExit):
            # The export CLI raises SystemExit with details for its local operator.
            # Never send partial counts, identifiers or exception text to the agent.
            return UNCONFIRMED

    return check_payment_export


def payment_export_tool(authorize):
    """Pass the returned function node in a Railtracks agent's tool_nodes."""
    import railtracks as rt

    return rt.function_node(status_reader(authorize))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", help="absolute path to the original synthetic queue")
    parser.add_argument("--railtracks", action="store_true", help="run through a model-free Flow")
    args = parser.parse_args()

    def selection():
        return Jobs(args.database), OWNER, PAYMENTS

    if args.railtracks:
        import railtracks as rt

        flow = rt.Flow(name="Payment export status", entry_point=payment_export_tool(selection))
        result = flow.invoke()
    else:
        result = status_reader(selection)()
    print(result)
    if result == UNCONFIRMED:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
