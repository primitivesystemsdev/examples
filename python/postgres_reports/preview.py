"""Try the worker's invoice calculation without saving a job or opening a database."""

from first_worker.app_jobs.calculation import calculate
from first_worker.app_jobs.jobs import check_source, encode


if __name__ == "__main__":
    check_source()
    batch = {"invoices": [6000, 2500, 9000, 6000, 3500], "payment": 12000}
    print(encode(calculate(batch)))
