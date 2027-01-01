"""Build astro-link-review.zip from a reviewed examples checkout or extracted git archive.

From the repository root run python3 -I -B examples/astro-link-review/bundle.py OUTPUT.zip
The Astro and First Worker inputs were reviewed at 94035b3f1820b5bd00f31a117ddb940d25f98921.
"""

import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import stat
import zipfile

ROOT = Path(__file__).resolve().parents[2]
PREFIX = "astro-link-review/"
# Source, destination and SHA-256. Keep the worker and its queue definition in sync.
FILES = (
    ("LICENSE", "LICENSE", "e50040d3e65743d8190ef804b93462ebbc8759d954a616d8d5dc54b27e5f6f7c"),
    ("astro/check-pickup.mjs", "check-pickup.mjs", "46bbcd7622499d36c05dbaed76c8a4881443d7b84fdd2f875937047004f2cdeb"),
    ("astro/finish-review.mjs", "finish-review.mjs", "9ae2adce06b1645bb086303b508c6efa5fb8dd7d91f3496ffd80452ca287b0bc"),
    ("astro/queued.mjs", "queued.mjs", "ca9c0bb4ee11f2c2492cc9b427649b03a614f129758fd75e6096dbfd667d717e"),
    ("astro/src/lib/notes.mjs", "src/lib/notes.mjs", "28d1a1cb24b44da89871b21a4966f5e4182f9d385d35b670a98d6a3c6bbd6feb"),
    ("astro/src/lib/report.mjs", "src/lib/report.mjs", "d46b6ee0ed2d331a2cdb45dab55041226a0dd3c7a2303f8b9b85497661b1f2c8"),
    ("astro/jobs/link-review.ts", "jobs/link-review.ts", "fa986b6aedfce8b79d783cadf3b2e271047d7cb2f704a3b2fdbcefd9683a1077"),
    ("examples/function-worker.mjs", "first-job-links/worker.mjs", "91b0d3ef9c1e39852b391727897b45f067d2d9e05c3642c72449041973af288c"),
    ("examples/function-client.mjs", "first-job-links/client.mjs", "6b62daa6d98a6d484aaa4df72886f888e8a6ccbf3e158e2664fa2a3347796912"),
    ("examples/check-job-input.mjs", "first-job-links/check-job-input.mjs", "3decef5e558b836e20d49673e6546b3bc97dc71a08bec0b5fc677c253eb546db"),
    ("examples/astro-link-review/START.md", "START.md", "ea25662cb3829954936ab07af9f73da2c662007cbae7cd90469fd4b474898599"),
    ("examples/astro-link-review/job.json", "first-job-links/job.json", "20261dc8cf8c39ed8a1cb4d5508d6bf3f0a3ef30756a70e20471946fa505514d"),
    ("examples/astro-link-review/package.json", "package.json", "609158e6c5fbc237939fa3ddf7faab80ab690bdc0c8d584414a885130103c4e8"),
    ("examples/astro-link-review/trial.mjs.template", "trial.mjs", "487aca6a9c4b97fcde71c599881e06ece16dbf23957dd1be1fff82a1a4ed7a9b"),
)


def build(root=ROOT):
    root = Path(root).resolve(strict=True)
    out = BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_STORED) as archive:
        for source, target, expected in sorted(FILES, key=lambda item: item[1]):
            path = root / source
            if path.resolve(strict=True) != path or not path.is_file():
                raise ValueError(f"Expected a regular file without symlinks at {source}")
            data = path.read_bytes()
            if sha256(data).hexdigest() != expected:
                raise ValueError(f"Review changes to {source} before updating its digest")
            info = zipfile.ZipInfo(PREFIX + target, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o600) << 16
            archive.writestr(info, data)
    return out.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    destination = parser.parse_args().output
    try:
        data = build()
        with destination.open("xb") as output:
            output.write(data)
    except (OSError, ValueError) as error:
        raise SystemExit(f"Build failed. Do not use the destination. {error}") from None
    print(sha256(data).hexdigest())
