"""Does the first invoice match need a background worker? Time it on your machine.

From the examples repository with Python 3.11 or later, run

    python3 -EBS python/invoice_timing.py

Compare the larger batch with the time your route can spend.
Leave room for HTTP, validation, storage and other requests. If a method fits under
load and can stop with the request, keep it inline.

If accepted work must survive a crash or restart, save it before
replying, however fast it runs. A quick calculation doesn't save anything.

Don't paste the bitset version into calculation.py while jobs are pending.
Changing that file changes the queue revision and strands those jobs.
"""

import argparse
from time import perf_counter

from first_worker.app_jobs.calculation import calculate

# Each case has a name, invoices in cents, a payment in cents and the known answer.
CHECKS = (
    ("duplicate amounts", [50, 50, 75], 100, 2),
    ("one use per invoice", [50, 75], 100, None),
    ("unreachable payment", [20, 40], 50, None),
    ("fewest invoices", [50, 75, 125], 125, 1),
)
# A month of 100 invoices. Any 16 of the original pairs sum to 250,000 cents.
# Even 31 copies of the largest amount (8,058 cents) fall short.
MONTH = [value for i in range(50) for value in (7_812 - 5 * i, 7_813 + 5 * i)]
TIMED = (
    ("Small", [50, 75], 125, 2),
    ("Month end", MONTH, 250_000, 32),
)


def calculate_bitsets(batch):
    """Return the same answer as calculate using one integer per invoice count."""
    # Use only the demo’s validated bounds of 1–100 invoices and 1–250,000 cents.
    target = batch["payment"]
    mask = (1 << (target + 1)) - 1
    # Bit s of reach[k] is set when exactly k distinct invoices total s cents.
    reach = [1]
    for value in batch["invoices"]:
        reach.append(0)
        # Walk backwards so each invoice can contribute at most once.
        for count in range(len(reach) - 1, 0, -1):
            reach[count] |= (reach[count - 1] << value) & mask
    fewest = next((k for k, sums in enumerate(reach) if (sums >> target) & 1), None)
    return {"minimumInvoices": fewest}


def run_once(function, batch):
    start = perf_counter()
    answer = function(batch)
    return answer, perf_counter() - start


def compare(name, invoices, payment, expected):
    batch = {"invoices": invoices, "payment": payment}
    app_answer, app_time = run_once(calculate, batch)
    bit_answer, bit_time = run_once(calculate_bitsets, batch)
    if not app_answer == bit_answer == {"minimumInvoices": expected}:
        raise SystemExit(f"{name} expected {expected}, got {app_answer} and {bit_answer}.")
    return app_time, bit_time


def readable(seconds):
    if seconds >= 1:
        return f"{seconds:.2f} seconds"
    if seconds >= 0.001:
        return f"{seconds * 1_000:.2f} milliseconds"
    return f"{seconds * 1_000_000:.2f} microseconds"


def main():
    argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter,
    ).parse_args()
    for case in CHECKS:
        compare(*case)
    print("Both methods matched on", ", ".join(case[0] for case in CHECKS) + ".")
    print("Warm timings, one run per method and case. Imports and those checks ran first.")
    for name, invoices, payment, expected in TIMED:
        print(f"\n{name}, {len(invoices)} invoices, payment {payment:,} cents", flush=True)
        app_time, bit_time = compare(name, invoices, payment, expected)
        print(f"  Same answer      {expected} invoices")
        print(f"  App calculate    {readable(app_time)}")
        print(f"  Integer bitsets  {readable(bit_time)}")
    print("\nThese single samples cover calculation time only. Test under load before choosing.")


if __name__ == "__main__":
    main()
