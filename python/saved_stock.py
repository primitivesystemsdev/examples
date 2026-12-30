"""Read one completed 300-unit Streamlit demo. Never run or repair the worker."""

import json
import os
import re
import sqlite3
import stat
from contextlib import closing
from pathlib import Path

from first_worker import local
from forecasts import _validated_output
from inventory_api import Stopped, _identifier, require


def _private_file(path):
    info = path.lstat()
    require(path.resolve(strict=True) == path and stat.S_ISREG(info.st_mode))
    require(info.st_uid == os.geteuid() and not info.st_mode & 0o077 and info.st_nlink == 1)
    return info


def saved(database: Path, revision: str) -> dict:
    """Use the original private database and the revision retained at approval."""
    try:
        require(isinstance(revision, str) and re.fullmatch(r"[0-9a-f]{32}", revision))
        path = database.absolute()
        original = _private_file(path)
        target = local.TARGET
        with closing(sqlite3.connect(path.as_uri() + "?mode=ro", uri=True, isolation_level=None)) as db:
            db.execute("BEGIN")
            local.check_calculation(db)
            require(db.execute("SELECT count(*) FROM demo_source").fetchone() == (1,))
            row, = db.execute("""
                SELECT f.units, f.request_key, f.run, f.answer
                FROM stock s JOIN forecasts f USING (owner, item, revision)
                JOIN demo d ON d.key = f.request_key AND d.run = f.run
                           AND d.stock = f.units AND d.answer = f.answer
                WHERE s.owner = 1 AND s.item = 1 AND s.revision = ? AND f.units = 300
                  AND f.workspace = ? AND f.project = ? AND f.version = ?
                  AND typeof(f.sent) = 'integer' AND f.sent > 0 AND f.terminal = 'succeeded'
                  AND typeof(f.answer) = 'text' AND length(f.answer) BETWEEN 1 AND 128
            """, (revision, target.workspace, target.project, target.version)).fetchmany(2)
            require(os.path.samestat(original, _private_file(path)))

        units, key, run, answer = row
        require(type(units) is int and re.fullmatch(r"[0-9a-f]{32}", key) and _identifier(run, "run"))
        result = json.loads(answer)
        # Both copies must use the worker's exact serialization. Duplicate keys
        # cannot survive a round trip, even when their values agree.
        require(_validated_output(result, units) == answer)
        return {"revision": revision, "units": units, "result": result}
    except Exception:
        # Source, filesystem and SQLite errors can contain paths or private values.
        raise Stopped("Check the original private shop, revision and completed forecast.") from None
