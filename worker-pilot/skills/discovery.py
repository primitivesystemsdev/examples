"""Build the static skills catalog beside the install page, without running a CLI.

For the project and picker URLs, run
    python3 -ISB worker-pilot/skills/discovery.py --site site
For just the picker, run
    python3 -ISB worker-pilot/skills/discovery.py site/skills
"""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[2]
GUIDES = ("first-node-csv-worker", "first-fastapi-worker", "first-django-worker",
          "approved-job-receipt", "first-pydantic-ai-worker", "first-postgres-worker",
          "first-typescript-worker", "first-python-worker", "first-javascript-worker")
SCHEMA = "https://schemas.agentskills.io/discovery/0.2.0/schema.json"


def build(destination, *, site=False):
    page = destination / "skills" if site else destination
    catalog_dir = Path(".well-known/agent-skills")
    destinations = [page / catalog_dir]
    if site:
        destinations.append(destination / catalog_dir)
    for directory in destinations:
        if any(p.is_symlink() for p in (destination, page, directory.parent, directory)):
            raise ValueError("Use a fresh local staging directory")
        if directory.exists():
            raise FileExistsError(directory)

    source = ROOT / "skills"
    catalog = json.loads((source / "index.json").read_bytes())["skills"]
    license_text = (source / "LICENSE").read_bytes()
    if [item["name"] for item in catalog] != list(GUIDES) or license_text != (ROOT / "LICENSE").read_bytes():
        raise ValueError("Check the reviewed guides and license")
    entries, archives = [], {}
    for item in catalog:
        name = item["name"]
        paths = ["SKILL.md"]
        if name == "approved-job-receipt":
            paths.append("references/acceptance.md")
        files = {path: (source / name / path).read_bytes() for path in paths}
        version = ".".join(sha256(data).hexdigest() for data in files.values())
        if item["files"] != paths or item["version"] != version:
            raise ValueError(f"Check skills/index.json for {name}")
        header = re.match(r"---\nname: ([\w-]+)\n(?:license: MIT\n)?description: (.+)\n---\n",
                          files["SKILL.md"].decode())
        if not header or header[1] != name:
            raise ValueError(f"Check frontmatter for {name}")

        # Manual downloads include a parent folder. The CLI expects SKILL.md at the root.
        buffer = BytesIO()
        with ZipFile(buffer, "w") as archive:
            for path, data in {**files, "LICENSE": license_text}.items():
                info = ZipInfo(path)  # Fixed timestamp and uncompressed bytes.
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                archive.writestr(info, data)
        digest = sha256(buffer.getvalue()).hexdigest()
        filename = f"{name}-{digest}.zip"
        archives[filename] = buffer.getvalue()
        entries.append(dict(name=name, description=header[2], type="archive",
                            url="./" + filename, digest="sha256:" + digest))

    output = page / catalog_dir
    output.mkdir(parents=True, exist_ok=False)
    for filename, data in archives.items():
        (output / filename).write_bytes(data)
    write_index(output, entries)

    if site:
        # Resolve from the project index to the same immutable archives.
        root = destination / catalog_dir
        root.mkdir(parents=True, exist_ok=False)
        prefix = "../../skills/.well-known/agent-skills/"
        write_index(root, [dict(entry, url=prefix + entry["url"].removeprefix("./"))
                           for entry in entries])


def write_index(directory, entries):
    index = {"$schema": SCHEMA, "skills": entries}
    (directory / "index.json").write_bytes((json.dumps(index, indent=2) + "\n").encode())


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--site":
        build(Path(sys.argv[2]), site=True)
    elif len(sys.argv) == 2 and not sys.argv[1].startswith("-"):
        build(Path(sys.argv[1]))
    else:
        sys.exit(__doc__)
