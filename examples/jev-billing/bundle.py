"""Build from the reviewed checkout with Python 3.10+ and no network.

    python3 -IBS examples/jev-billing/bundle.py NEW_OUTPUT_DIRECTORY

Review changes to the source digest before refreshing a release. The recorded
Jev demo and its MIT notice belong together. Never include a working queue.
"""

import argparse
import hashlib
import io
import json
from pathlib import Path
import zipfile


ROOT = Path(__file__).resolve().parents[2]
NAME = 'jev-billing-offline.zip'
# SHA-256 of the sorted file checksums. Includes First Worker 0.48.0 runtime bytes.
SOURCE_DIGEST = 'f370aced3d903f1bec90abc86d860a0528e890401da0bd63b5b6006a6d96e7b1'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def build(root):
    def read(relative):
        path = root / relative
        if path.resolve(strict=True) != path or not path.is_file():
            raise ValueError(f'Expected a regular file in the checkout: {relative}')
        return path.read_bytes()

    files = {'LICENSE': read('LICENSE')}
    for name in ('check.mts', 'check.test.mjs', 'handoff.mjs', 'invoice.json'):
        files[name] = read('examples/jev-billing/' + name)
    for name in ('decision.json', 'JEV-LICENSE', 'START.md', 'verify.mjs'):
        files[name] = read('examples/jev-billing/offline/' + name)

    # Same entry binding as --init --from './check.mts#check'.
    job = {'spec': './check.mts#check', 'sha256': digest(files['check.mts'])}
    files['first-job/job.json'] = (json.dumps(job, indent=2) + '\n').encode()
    files['first-job/LICENSE'] = files['LICENSE']
    for name, source in (
        ('worker.mjs', 'function-worker.mjs'),
        ('client.mjs', 'function-client.mjs'),
        ('check-job-input.mjs', 'check-job-input.mjs'),
        ('_serve.mjs', 'own-function/serve.mjs'),
    ):
        files['first-job/' + name] = read('examples/' + source)

    checksums = ''.join(f'{digest(data)}  {name}\n' for name, data in sorted(files.items()))
    if digest(checksums.encode()) != SOURCE_DIGEST:
        raise ValueError('Billing kit inputs changed. Review the files and provenance before rebuilding.')

    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w') as archive:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo('jev-billing/' + name, (2026, 12, 27, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100600 << 16
            archive.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return buffer.getvalue()


def write(output):
    data = build(ROOT)
    line = f'{digest(data)}  {NAME}\n'
    output.mkdir(mode=0o700)
    with (output / NAME).open('xb') as archive:
        archive.write(data)
    with (output / 'SHA256SUMS').open('xb') as sums:
        sums.write(line.encode())
    return line


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    print(write(parser.parse_args().output), end='')
