"""Build a reproducible worker-planner-local ZIP with Python 3.11+.

Copies four files from one pinned MCPB release and adds a skill, manifests, a guide and a local marketplace.
Never fetches, extracts to disk, runs the server or overwrites a file.
"""

import hashlib
import io
import json
import os
import stat
import sys
import zipfile
from pathlib import Path

ROOT = Path(os.path.abspath(__file__)).parent
ROOT_DIR = "worker-planner-trial/"
FOLDER = ROOT_DIR + "worker-planner-local/"
RELEASE_SIZE = 340754
RELEASE_SHA256 = "22d063b6346221de1c550b17c35aa5e925faf8e5468ba3d8ef87303cdf6bd518"
RELEASE_FILES = ["LICENSE", "THIRD-PARTY-NOTICES.txt", "comparison.html", "server.mjs"]
OMITTED = "manifest.json"
LOCAL_FILES = ["README.md", "mcp.json", "plugin.json", "skills/plan-first-worker/SKILL.md"]
SERVERS = {
    "planner": {"type": "stdio", "command": "node", "args": ["${PLUGIN_ROOT}/server.mjs"]}
}


def read(name, size=None):
    path = Path(os.path.abspath(name))
    if any(part.is_symlink() for part in (path, *path.parents)):
        raise ValueError(f"Path contains a symlink: {path}")
    if not stat.S_ISREG(path.lstat().st_mode):
        raise ValueError(f"Not a regular file: {path}")
    if size is not None and path.stat().st_size != size:
        raise ValueError("Unexpected MCPB size")
    return path.read_bytes()


def read_release(name):
    data = read(name, RELEASE_SIZE)
    if len(data) != RELEASE_SIZE or hashlib.sha256(data).hexdigest() != RELEASE_SHA256:
        raise ValueError("The MCPB does not match the pinned size and SHA256")
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        if sorted(archive.namelist()) != sorted([*RELEASE_FILES, OMITTED]):
            raise ValueError("The MCPB does not contain exactly the five expected files")
        return {name: archive.read(name) for name in RELEASE_FILES}


def read_local():
    files = {name: read(ROOT / name) for name in LOCAL_FILES}
    for name, data in files.items():
        if b"\r" in data:  # A CRLF checkout would change the ZIP digest.
            raise ValueError(f"Expected LF line endings in {name}")
    plugin, mcp = json.loads(files["plugin.json"]), json.loads(files["mcp.json"])
    for name, value in (("plugin.json", plugin), ("mcp.json", mcp)):
        schema = value.get("$schema") if isinstance(value, dict) else None
        stem = Path(name).stem
        if schema != f"https://agent-plugins.org/schemas/1.0.0/{stem}.schema.json":
            raise ValueError(f"Expected an Agent Plugins 1.0.0 $schema in {name}")
    if (plugin.get("name"), plugin.get("version")) != ("worker-planner-local", "1.0.0"):
        raise ValueError("Expected worker-planner-local version 1.0.0 in plugin.json")
    if mcp != {"$schema": mcp["$schema"], "mcpServers": SERVERS}:
        raise ValueError("mcp.json must define only the expected planner server")
    return files


def build(release):
    files = read_release(release) | read_local()
    files = {FOLDER + name: data for name, data in files.items()}
    catalog = read(ROOT / "marketplace.json")
    if b"\r" in catalog or json.loads(catalog) != {
        "name": "primitive-local-trial",
        "interface": {"displayName": "Primitive Systems local trial"},
        "plugins": [{
            "name": "worker-planner-local",
            "source": {"source": "local", "path": "./worker-planner-local"},
            "policy": {"installation": "AVAILABLE", "authentication": "ON_INSTALL"},
            "category": "Developer Tools",
        }],
    }:
        raise ValueError("Expected a single local plugin in marketplace.json")
    files[ROOT_DIR + ".agents/plugins/marketplace.json"] = catalog
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_STORED) as archive:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3  # Unix, so the mode below applies.
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(info, data)
    return buffer.getvalue()


def main():
    if len(sys.argv) != 3 or not sys.argv[2].endswith(".zip"):
        sys.exit("Usage: python3 -ISB bundle.py RELEASE.mcpb worker-planner-local.zip")
    try:
        data = build(sys.argv[1])
        output = open(sys.argv[2], "xb")  # Refuses existing files and symlinks.
    except (OSError, ValueError, zipfile.BadZipFile) as error:
        sys.exit(f"No ZIP created: {error}")
    try:
        with output:
            output.write(data)
    except OSError as error:
        sys.exit(f"Incomplete ZIP left at the destination: {error}")
    print(hashlib.sha256(data).hexdigest())


if __name__ == "__main__":
    main()
