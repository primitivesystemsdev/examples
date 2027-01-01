"""Offline build with the verified 0.91.1 first-worker package, Python 3.14 and Node."""
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import sys
import tarfile
import tempfile
import zipfile

archive_sha = "0d24c2904c438b76a5ff1318f6397346b1dc778036b9b5b919dc76d50d3eb6ae"
target = "shopify-price-worker"
spec = "./audit.mts#auditTwentyOffers"
sources = {
    "START.md": "c5c5ed010e4b8407d40d2423596dbfe7784f1090331da98fdd9bc9d9b050c296",
    "audit.mts": "e15bea566796da323086e9c342205121b4a1691dc499db3bbe58582f74d36da5",
    "demo.mts": "eff0220a0b1d503e6cebf110cbd0cb2755d7d8c217ba08edbbc5c123b2b7e33f",
    "price-action.mts": "e6a76d1558b7c8ee43a6452c7a10d0b15477717bf4c3591c5e6fcaad0f3fd936",
    "reopen.mts": "afa360d29e2f204ae8d52445a8cd66a7cf127c9b2130dd8cf303757f2e52791d",
    "sample.mts": "5a7c704bd7f5a3b4f7a7cefb95993c9cb16172d57c5e0a04b6de2581a5b44a9e",
}
generated = {
    "job.json", "worker.mjs", "check-job-input.mjs", "client.mjs", "client.d.mts",
    "_serve.mjs", "LICENSE", ".gitignore",
}
excluded = {"route.mjs", "route.d.mts", "save-text.mjs", "README.md"}


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def file(path):
    require(stat.S_ISREG(path.lstat().st_mode), path)
    return path.read_bytes()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def package(tgz, worker):
    require(sha(file(tgz)) == archive_sha, "Unexpected npm tarball")
    expected = set()
    with tarfile.open(tgz, "r:gz") as archive:
        for item in archive:
            name = item.name.removeprefix("package/")
            require(item.isfile() and name != item.name and name not in expected, item.name)
            require(not name.startswith("/") and ".." not in name.split("/"), name)
            expected.add(name)
            require(archive.extractfile(item).read() == file(worker / name), name)
    actual = set()
    for entry in worker.rglob("*"):
        require(not entry.is_symlink(), entry)
        if not entry.is_dir():
            actual.add(entry.relative_to(worker).as_posix())
    require(expected == actual, "Package file list differs")
    print("Full npm package verified:", len(actual), "files")


def build(source, worker, tgz, output, node):
    for directory in (source, worker):
        require(stat.S_ISDIR(directory.lstat().st_mode), directory)
    package(tgz, worker)
    files = {"LICENSE": file(worker / "LICENSE")}
    for name, digest in sources.items():
        files[name] = file(source / name)
        require(sha(files[name]) == digest, name)
    output.mkdir(mode=0o700)
    with tempfile.TemporaryDirectory(dir=output) as draft:
        root = Path(draft)
        (root / "audit.mts").write_bytes(files["audit.mts"])
        subprocess.run([node, worker / "examples/first-worker.mjs", "--init", "--from", spec],
                       cwd=root, env={}, check=True, timeout=15, stdout=subprocess.DEVNULL)
        folder = root / "first-job"
        require(stat.S_ISDIR(folder.lstat().st_mode), folder)
        require({p.name for p in folder.iterdir()} == generated | excluded, "Unexpected generated files")
        for name in generated:
            files["first-job/" + name] = file(folder / name)
    require(json.loads(files["first-job/job.json"]) == {"spec": spec, "sha256": sources["audit.mts"]}, "Worker binding")
    require(files["first-job/LICENSE"] == files["LICENSE"], "License")
    zip_path = output / (target + ".zip")
    # Stored entries avoid compressor-dependent bytes. No host time, owner, comments or paths.
    with zipfile.ZipFile(zip_path, "x", compression=zipfile.ZIP_STORED) as archive:
        for name in ["", "first-job/"] + sorted(files):
            info = zipfile.ZipInfo(target + "/" + name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = ((stat.S_IFREG | 0o600) << 16 if name in files
                                  else ((stat.S_IFDIR | 0o700) << 16) | 0x10)
            archive.writestr(info, files.get(name, b""))
    digest = sha(file(zip_path)) + "  " + zip_path.name + "\n"
    (output / (zip_path.name + ".sha256")).write_bytes(digest.encode("ascii"))
    print(digest, end="")


if __name__ == "__main__":
    if len(sys.argv) != 6:
        raise SystemExit("bundle.py SOURCE_DIR PACKAGE_DIR PACKAGE_TGZ NEW_OUTPUT_DIR NODE_BINARY")
    os.umask(0o077)
    build(*(Path(p).absolute() for p in sys.argv[1:]))
