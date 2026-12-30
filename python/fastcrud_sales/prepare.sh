#!/bin/sh
# Run from the example directory. Download into a new private folder only.
set -eu
umask 077
trial="${HOME:?}/fastcrud-day"
mkdir -m 700 "$trial"
cp sales.py test_sales.py calculation.py requirements.txt "$trial/"
cd "$trial"

download() {
  curl -q --fail --silent --show-error --location --proto '=https' \
    --proto-redir '=https' --output "$1" "$2"
  printf '%s  %s\n' "$3" "$1" | shasum -a 256 -c -
}

wheel=primitive_fastapi_forecast_demo-0.0.11-py3-none-any.whl
download "$wheel" \
  "https://github.com/primitivesystemsdev/examples/releases/download/python-worker-6113f6e8/$wheel" \
  026352fd0ff164e660aae6a582704b71186ea4d84e6b33c6945ffea24bc37ed2
download handoff.py \
  https://raw.githubusercontent.com/primitivesystemsdev/fastapi-background-worker/8cf5a98695fa491a9af9d7e97e1e07525a5143e3/handoff.py \
  f25d33a85ae114c8ffb6f3273a4c13f3bb4d9d08e5a8daecd7273af4adb7d48d

# Generate only the local worker and its license. Keep the original invoice
# calculation in the wheel. Replace the fresh copy with the reviewed sales sum.
env -u PYTHONHOME PYTHONPATH="./$wheel" python3 -BPS -c \
  'from first_worker.scaffold import main; main()' report_jobs --app-jobs
cp calculation.py report_jobs/calculation.py
printf '%s  %s\n' 575d6c9fd885599685bbe7efe7bebcf8c9b0d0a22a2883c8273059e418ecd26c \
  report_jobs/calculation.py | shasum -a 256 -c -
printf 'Ready in %s\n' "$trial"
