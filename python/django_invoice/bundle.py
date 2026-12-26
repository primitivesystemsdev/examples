"""Build a reproducible ZIP of the public example. Never overwrites a file."""

import argparse
import hashlib
import io
import re
import stat
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = (
    "django_invoice/README.md",
    "django_invoice/__init__.py",
    "django_invoice/__main__.py",
    "django_invoice/admin_report.md",
    "django_invoice/admin_report.py",
    "django_invoice/backend.py",
    "django_invoice/check.py",
    "django_invoice/tasks.py",
    "first_worker/__init__.py",
    "first_worker/app_jobs/__init__.py",
    "first_worker/app_jobs/__main__.py",
    "first_worker/app_jobs/calculation.py",
    "first_worker/app_jobs/jobs.py",
)
REQUEST_FILES = (
    "django_invoice/record_match.py",
    "django_invoice/request.md",
    "django_invoice/request_order.py",
    "django_invoice/work_invoice.py",
)
BILLING_FILES = (
    "django_billing/CSV.md",
    "django_billing/README.md",
    "django_billing/check_export_matches.py",
    "django_billing/check_matches.py",
    "django_billing/demo_csv.py",
    "django_billing/export_matches.py",
    "django_billing/match_csv.py",
    "django_billing/match_rows.py",
    "django_billing/matches.py",
    "django_invoice/__init__.py",
    "django_invoice/backend.py",
    "django_invoice/tasks.py",
    "first_worker/__init__.py",
    "first_worker/app_jobs/__init__.py",
    "first_worker/app_jobs/__main__.py",
    "first_worker/app_jobs/calculation.py",
    "first_worker/app_jobs/jobs.py",
)
MEMBERS = {name: name for name in FILES}
MEMBERS |= {f"{package}/LICENSE": "LICENSE" for package in ("django_invoice", "first_worker")}


# Keep the install links on GitHub. They point to an earlier release at build time.
CHECKOUT_SECTIONS = {
    "django_invoice/README.md": 2,
    "django_invoice/request.md": 2,
    "django_billing/README.md": 1,
}


def local_guide(source, data):
    sections = data.split(b"<!-- checkout-only -->\n")
    end = b"<!-- /checkout-only -->\n"
    if (len(sections) != CHECKOUT_SECTIONS.get(source, 0) + 1 or end in sections[0]
            or any(section.count(end) != 1 for section in sections[1:])):
        raise RuntimeError(f"Check checkout-only sections in {source}")
    guide = sections[0] + b"".join(section.split(end)[1] for section in sections[1:])
    if re.search(rb"/releases/|--max-filesize|\bcurl\b|uv run|\b[0-9a-f]{64}\b", guide, re.I):
        raise RuntimeError(f"Download instructions remain in {source}")
    return guide


def start_here(with_request):
    module, guide = ("request_order", "request.md") if with_request else ("check", "README.md")
    return f"""# Run the Django invoice example

Run this from the extracted folder containing `django_invoice/` and
`first_worker/`. Use CPython 3.12–3.14 with SQLite and Django 6.1.4 in a
virtual environment. Review both packages first.

```sh
python -B -m django_invoice.{module}
```

Expect `OK`. [Follow the example](django_invoice/{guide}) to use it in a development app.
""".encode()


def build(*, with_request=False, billing_csv=False):
    members = MEMBERS.copy()
    if billing_csv:
        members = {f"python/{name}": name for name in BILLING_FILES}
        members["README.md"] = "django_billing/DOWNLOAD.md"
        for package in ("django_billing", "django_invoice", "first_worker"):
            members[f"python/{package}/LICENSE"] = "LICENSE"
        members = {f"django-billing-csv/{name}": source for name, source in members.items()}
    else:
        members["README.md"] = None
        if with_request:
            members.update({name: name for name in REQUEST_FILES})
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_STORED) as archive:
        for name, source in sorted(members.items()):
            if source is None:
                data = start_here(with_request)
            else:
                path = ROOT / source
                if path.resolve(strict=True) != path or not path.is_file():
                    raise OSError(f"Not a regular file inside the example: {source}")
                data = path.read_bytes()
                if source.endswith(".md"):
                    data = local_guide(source, data)
            info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3  # Use Unix file modes on every build host.
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            if source == "django_billing/README.md":
                # The other two demos are outside this download.
                data = data.replace(
                    b"](../django_invoice/",
                    b"](https://github.com/primitivesystemsdev/examples/blob/main/python/django_invoice/",
                )
            archive.writestr(info, data)
    return buffer.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", metavar="OUTPUT.zip")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(
        "--billing-csv", action="store_true",
        help="Package only the Django admin invoice CSV example and its local worker.",
    )
    mode.add_argument(
        "--with-request", action="store_true",
        help="Include the Django request test, result collection command and guide.",
    )
    args = parser.parse_args()
    destination = args.output
    try:
        data = build(with_request=args.with_request, billing_csv=args.billing_csv)
        output = open(destination, "xb")
    except (OSError, RuntimeError) as error:
        sys.exit(f"No ZIP created: {error}")
    try:
        with output:
            output.write(data)
    except OSError as error:
        sys.exit(f"Incomplete ZIP left at the destination: {error}")
    print(hashlib.sha256(data).hexdigest())


if __name__ == "__main__":
    main()
