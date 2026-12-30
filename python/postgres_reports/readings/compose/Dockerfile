FROM python:3.13-slim-bookworm@sha256:e7eb637a371cde6969075753238611dfda78dc9eeea4b5790708ebf4f1addee7

WORKDIR /app
COPY --chmod=0444 postgres_reports/readings/compose/requirements.txt ./
RUN python -m pip install --no-cache-dir --disable-pip-version-check \
    --only-binary=:all: --require-hashes -r requirements.txt

# Create the package directories with traversal permission before copying files.
RUN mkdir -p first_worker/app_jobs postgres_reports/readings
COPY --chmod=0444 LICENSE ./
COPY --chmod=0444 first_worker/__init__.py ./first_worker/
COPY --chmod=0444 first_worker/app_jobs/__init__.py first_worker/app_jobs/jobs.py first_worker/app_jobs/calculation.py ./first_worker/app_jobs/
COPY --chmod=0444 postgres_reports/__init__.py postgres_reports/db.py postgres_reports/service.py ./postgres_reports/
COPY --chmod=0444 postgres_reports/readings/__init__.py postgres_reports/readings/worker.py postgres_reports/readings/routes.py postgres_reports/readings/service.py ./postgres_reports/readings/
COPY --chmod=0444 postgres_reports/readings/compose/api.py postgres_reports/readings/compose/demo.py ./
USER 10001:10001
