import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { hash } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { fileURLToPath } from "node:url";
import express from "express";
import { exportRouter } from "./exports.mjs";

const cli = fileURLToPath(import.meta.resolve("@primitivesystemsdev/first-worker/examples/first-worker.mjs"));

function setup(t, canExport, options) {
  const root = mkdtempSync(join(tmpdir(), "express-export-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const run = (cwd, ...args) => execFileSync(process.execPath, args, { cwd, env: {}, encoding: "utf8" });
  run(root, cli, "--init");
  const dir = join(root, "first-export");
  const work = () => JSON.parse(run(dir, "worker.mjs", "work-next"));

  // The test controls the signed-in user on the server, never via an HTTP header.
  async function asUser(user, exercise, dropReply = false) {
    const db = new DatabaseSync(join(dir, "first-export.sqlite"));
    const app = express();
    app.use("/exports", (req, res, next) => {
      req.user = user;
      if (dropReply) res.json = () => res.destroy();
      next();
    }, exportRouter(db, canExport, options));
    const server = app.listen(0, "127.0.0.1");
    try {
      await once(server, "listening");
      const url = `http://127.0.0.1:${server.address().port}/exports/report`;
      const put = (month, key = "report") => fetch(new URL(key, url), {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ month }),
      });
      const status = (method = "GET") => fetch(url, { method });
      const file = (method = "GET") => fetch(url + "/file", { method });
      const get = path => fetch(new URL(path, url));
      await exercise({ db, put, status, file, get });
    } finally {
      await new Promise(resolve => server.close(resolve));
      db.close();
    }
  }

  return { asUser, work, dir };
}

const alice = { id: "alice" };
const bob = { id: "bob" };

test("a new device can find the export by account after a lost reply", async t => {
  const allowed = new Set([alice.id, bob.id]);
  const { asUser, work } = setup(t, owner => allowed.has(owner), { history: true });
  await asUser(alice, async ({ put }) => {
    await assert.rejects(put("2026-11", "forget-this-key"), TypeError);
  }, true);

  const history = "/exports/saved/list";
  await asUser(alice, async ({ get }) => {
    const page = await get(history);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("cache-control"), /no-store/);
    const html = await page.text();
    assert.match(html, /2026-11.*Pending/);
    assert.doesNotMatch(html, /forget-this-key|Download CSV/);
  });

  // No HTTP process or notification is needed to find pending work.
  const saved = work();
  assert.equal(saved.status, "succeeded");
  let path;
  await asUser(alice, async ({ db, get }) => {
    // Start from the account page alone and follow the rendered link.
    const pageReply = await get(history);
    assert.match(pageReply.headers.get("content-type"), /^text\/html/);
    const html = await pageReply.text();
    const href = html.match(/href="([^"]+\/file)"/)[1];
    const download = new URL(href, "https://app.invalid" + history).pathname;
    const file = await get(download);
    assert.equal(file.status, 200);
    assert.equal(hash("sha256", await file.bytes()), saved.sha256);
    const stored = db.prepare("SELECT * FROM export_history").get();
    assert.doesNotMatch(JSON.stringify(stored), /alice|forget-this-key/);
    const list = await get("/exports");
    assert.match(list.headers.get("cache-control"), /no-store/);
    const page = await list.json();
    const ref = page.entries[0].ref;
    assert.match(ref, /^[a-f0-9-]{36}$/);
    assert.deepEqual(page, { entries: [{ ref, month: "2026-11" }], before: null });
    path = `/exports/saved/${ref}`;
    assert.equal((await (await get(path + "/status")).json()).sha256, saved.sha256);
    assert.equal(download, path + "/file");
  });
  await asUser(bob, async ({ get }) => {
    assert.deepEqual((await (await get("/exports")).json()).entries, []);
    const empty = await (await get(history)).text();
    assert.match(empty, /No saved exports/);
    assert.doesNotMatch(empty, /2026-11|Download CSV/);
    assert.equal((await get(path + "/status")).status, 404);
    assert.equal((await get(path + "/file")).status, 404);
  });
  allowed.delete(alice.id);
  for (const [user, denied] of [[alice, 403], [undefined, 401]]) {
    await asUser(user, async ({ get }) => {
      for (const route of ["/exports", history, path + "/status", path + "/file"]) {
        assert.equal((await get(route)).status, denied);
      }
    });
  }
  assert.equal(work().status, "idle");
});

test("history and the worker row commit together, without adopting older jobs", async t => {
  const { asUser, dir } = setup(t, () => true, { history: true });
  const legacy = new DatabaseSync(join(dir, "first-export.sqlite"));
  assert.throws(() => exportRouter(legacy, undefined, { history: true }), /access check/);
  exportRouter(legacy);
  const id = hash("sha256", JSON.stringify([alice.id, "report"]));
  legacy.prepare("INSERT INTO exports (id, month) VALUES (?, ?)").run(id, "2026-10");
  legacy.close();
  await asUser(alice, async ({ db, get, put, status }) => {
    assert.equal((await (await status()).json()).month, "2026-10");
    assert.deepEqual((await (await get("/exports")).json()).entries, []);
    db.exec(`CREATE TRIGGER reject_history BEFORE INSERT ON export_history
      BEGIN SELECT RAISE(ABORT, 'test failure'); END`);
    assert.equal((await put("2026-11", "new")).status, 500);
    assert.equal((await get("/exports/new")).status, 404);
    db.exec("DROP TRIGGER reject_history");
    for (let i = 0; i < 21; i++) assert.equal((await put("2026-11", "n" + i)).status, 202);
    assert.equal((await put("2026-11", "n0")).status, 202);
    const first = await (await get("/exports")).json();
    assert.equal(first.entries.length, 20);
    const html = await (await get("/exports/saved/list")).text();
    assert.ok(html.includes(`href="?before=${first.before}"`));
    const last = await (await get("/exports?before=" + first.before)).json();
    assert.equal(last.entries.length, 1);
    assert.equal(last.before, null);
    assert.equal(new Set([...first.entries, ...last.entries].map(row => row.ref)).size, 21);
  });
});

test("a partially restored row is unavailable without hiding the rest of the history", async t => {
  const { asUser, work } = setup(t, () => true, { history: true });
  const history = "/exports/saved/list";
  await asUser(alice, async ({ put }) => {
    assert.equal((await put("2026-07", "oldest")).status, 202);
    assert.equal((await put("2026-08", "ready")).status, 202);
  });
  const completed = [work(), work()];
  const saved = completed.find(row => row.month === "2026-08");
  assert.equal(saved.status, "succeeded");

  let path;
  await asUser(alice, async ({ db, put, get }) => {
    assert.equal((await put("2026-09", "broken")).status, 202);
    for (let i = 0; i < 18; i++) assert.equal((await put("2026-10", "p" + i)).status, 202);
    const list = await (await get("/exports")).json();
    const refOf = month => list.entries.find(row => row.month === month).ref;
    path = `/exports/saved/${refOf("2026-09")}`;
    const readyRef = refOf("2026-08");
    const items = html => html.match(/<li>.*?<\/li>/g);
    const others = rows => rows.filter(row => !row.includes("2026-09"));
    const before = items(await (await get(history)).text());
    assert.equal(before.length, 20);
    assert.equal(before.filter(row => row.endsWith("</strong> Pending</li>")).length, 19);

    const csv = "id,item\n42,café\n";
    const fields = [1, Buffer.byteLength(csv), hash("sha256", csv), csv];
    const id = hash("sha256", JSON.stringify([alice.id, "broken"]));
    const restore = db.prepare("UPDATE exports SET rows = ?, bytes = ?, sha256 = ?, csv = ? WHERE id = ?");
    for (const missing of [0, 1, 2, 3]) {
      assert.equal(restore.run(...fields.with(missing, null), id).changes, 1);
      const page = await get(history);
      assert.equal(page.status, 200);
      const html = await page.text();
      const rows = items(html);
      assert.equal(rows.find(row => row.includes("2026-09")),
        `<li><strong>2026-09 · ${refOf("2026-09").slice(0, 8)}</strong> Unavailable</li>`);
      assert.deepEqual(others(rows), others(before));
      assert.ok(html.includes(`href="?before=${list.before}"`));
      assert.deepEqual(await (await get("/exports")).json(), list);
      for (const route of ["/status", "/file"]) {
        const reply = await get(path + route);
        assert.equal(reply.status, 500);
        assert.equal(reply.headers.get("content-disposition"), null);
        assert.equal(await reply.text(), "Internal Server Error");
      }
    }

    assert.ok(before.some(row => row.includes(`href="./${readyRef}/file"`)));
    const download = await get(`/exports/saved/${readyRef}/file`);
    assert.equal(download.status, 200);
    assert.equal(hash("sha256", await download.bytes()), saved.sha256);
    const older = items(await (await get(`${history}?before=${list.before}`)).text());
    assert.equal(older.length, 1);
    assert.match(older[0], /2026-07.*Download CSV/);

    // Other invalid values still close the whole page.
    const setMonth = db.prepare("UPDATE exports SET month = ? WHERE id = ?");
    setMonth.run("<b>", id);
    assert.equal((await get(history)).status, 500);
    setMonth.run("2026-09", id);
  });
  await asUser(bob, async ({ get }) => {
    assert.match(await (await get(history)).text(), /No saved exports/);
    assert.equal((await get(path + "/status")).status, 404);
    assert.equal((await get(path + "/file")).status, 404);
  });
});

test("a lost reply and a stopped Express app leave one recoverable export", async (t) => {
  const { asUser, work } = setup(t);
  await asUser(alice, async ({ put }) => {
    await assert.rejects(put("2026-11"), TypeError);
  }, true);
  await asUser(alice, async ({ put, status, file, get }) => {
    assert.equal((await get("/exports/saved/list")).status, 404);
    assert.deepEqual(await (await status()).json(), { status: "pending", month: "2026-11" });
    const retry = await put("2026-11");
    assert.equal(retry.status, 202);
    assert.equal(retry.headers.get("location"), "/exports/report");
    assert.equal((await put("2026-12")).status, 409);
    assert.equal((await file()).status, 409);
  });

  // No listener or web database connection is open while the CLI works.
  const saved = work();
  assert.equal(saved.status, "succeeded");
  assert.equal(saved.rows, 100_000);
  assert.equal(saved.sha256, "0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e");
  await asUser(alice, async ({ put, status, file }) => {
    assert.equal((await put("2026-11")).status, 200);
    assert.equal((await put("2026-12")).status, 409);
    const receipt = await (await status()).json();
    assert.equal(receipt.sha256, saved.sha256);
    const response = await file();
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-disposition"), /export-2026-11\.csv/);
    assert.match(response.headers.get("cache-control"), /no-store/);
    const csv = await response.bytes();
    assert.equal(csv.length, 2_377_880);
    assert.equal(hash("sha256", csv), receipt.sha256);
  });
  assert.deepEqual(work(), { status: "idle" });
});

test("two users can reuse a key without sharing an export", async (t) => {
  const { asUser, work } = setup(t);
  await asUser(undefined, async ({ put, status, file }) => {
    for (const response of [await put("2026-11"), await status(), await file()]) {
      assert.equal(response.status, 401);
    }
  });
  await asUser(alice, async ({ put }) => {
    assert.equal((await put("2026-13")).status, 400);
    assert.equal((await put("2026-11")).status, 202);
  });
  const first = work();
  await asUser(bob, async ({ put, status, file }) => {
    assert.equal((await status()).status, 404);
    assert.equal((await file()).status, 404);
    assert.equal((await put("2026-12")).status, 202);
  });
  const second = work();
  assert.notEqual(first.id, second.id);
  assert.equal(second.month, "2026-12");
  await asUser(alice, async ({ status }) => {
    assert.equal((await (await status()).json()).sha256, first.sha256);
  });
});

test("the owner loses export access while the server is stopped", async (t) => {
  const readers = new Set([alice.id]);
  const { asUser, work } = setup(t, async id => readers.has(id));
  await asUser(bob, async ({ status }) => assert.equal((await status()).status, 403));
  await asUser(alice, async ({ put }) => assert.equal((await put("2026-11")).status, 202));

  readers.delete(alice.id);
  const saved = work();
  assert.equal(saved.rows, 100_000);
  await asUser(alice, async ({ put, status, file }) => {
    for (const reply of [
      await put("2026-11"), await status(), await status("HEAD"), await file(), await file("HEAD"),
    ]) {
      assert.equal(reply.status, 403);
      assert.match(reply.headers.get("cache-control"), /no-store/);
      assert.equal(reply.headers.get("location"), null);
      assert.equal(reply.headers.get("content-disposition"), null);
      assert.match(await reply.text(), /^(Forbidden)?$/);
    }

    readers.add(alice.id);
    assert.equal((await (await status()).json()).sha256, saved.sha256);
    assert.equal(hash("sha256", await (await file()).bytes()), saved.sha256);
  });
  assert.deepEqual(work(), { status: "idle" });
});

test("a failed permission check never saves the request", async (t) => {
  const { asUser, work } = setup(t, async () => { throw Error("private lookup failed"); });
  await asUser(alice, async ({ put }) => {
    const reply = await put("2026-11");
    assert.equal(reply.status, 503);
    assert.equal(reply.headers.get("retry-after"), "1");
    assert.equal(await reply.text(), "Service Unavailable");
  });
  assert.deepEqual(work(), { status: "idle" });
});

test("a partial restore cannot acknowledge a retry or serve a receipt or file", async (t) => {
  const { asUser } = setup(t);
  await asUser(alice, async ({ put }) => assert.equal((await put("2026-11")).status, 202));
  await asUser(alice, async ({ db, put, status, file }) => {
    const csv = "id,item\n42,café\n";
    const fields = [1, Buffer.byteLength(csv), hash("sha256", csv), csv];
    const restore = db.prepare("UPDATE exports SET rows = ?, bytes = ?, sha256 = ?, csv = ?");
    const snapshot = db.prepare("SELECT * FROM exports");
    for (const missing of [0, 1, 2, 3]) {
      restore.run(...fields.with(missing, null));
      const before = snapshot.all();
      for (const response of [
        await put("2026-11"), await status(), await status("HEAD"), await file(), await file("HEAD"),
      ]) {
        assert.equal(response.status, 500);
        assert.equal(response.headers.get("location"), null);
        assert.equal(response.headers.get("content-disposition"), null);
        assert.match(response.headers.get("cache-control"), /no-store/);
        assert.match(response.headers.get("content-type"), /^text\/plain/);
        assert.equal(await response.text(), response.body ? "Internal Server Error" : "");
      }
      assert.equal((await put("2026-12")).status, 409);
      assert.deepEqual(snapshot.all(), before);
    }
    restore.run(...fields);
    assert.equal((await (await status()).json()).status, "succeeded");
    assert.equal(await (await file()).text(), csv);
  });
});

test("a file that contradicts its receipt is never sent", async (t) => {
  const { asUser, work } = setup(t);
  await asUser(alice, async ({ put }) => assert.equal((await put("2026-11")).status, 202));
  const saved = work();
  await asUser(bob, async ({ put, file }) => {
    assert.equal((await file()).status, 404);
    assert.equal((await put("2026-12")).status, 202);
  });
  const other = work();

  await asUser(alice, async ({ db, status, file }) => {
    // Only the disposable database from setup() changes, one row at a time.
    const change = (set, ...values) => {
      assert.equal(db.prepare(`UPDATE exports SET ${set} WHERE id = ?`).run(...values, saved.id).changes, 1);
    };
    const intact = async () => {
      const head = await file("HEAD");
      assert.equal(head.status, 200);
      assert.equal(head.headers.get("content-length"), String(saved.bytes));
      const response = await file();
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("content-type"), "text/csv; charset=utf-8");
      const csv = await response.bytes();
      assert.equal(csv.length, saved.bytes);
      assert.equal(hash("sha256", csv), saved.sha256);
      return new TextDecoder().decode(csv);
    };
    const csv = await intact();
    const wrong = `${csv[0] === "#" ? "!" : "#"}${csv.slice(1)}`;
    assert.equal(Buffer.byteLength(wrong), saved.bytes);

    for (const [name, set, ...values] of [
      ["wrong body with the same byte count", "csv = ?", wrong],
      ["truncated body", "csv = ?", csv.slice(0, 1000)],
      ["byte count mismatch", "bytes = bytes + 1"],
    ]) {
      change(set, ...values);
      const receipt = await (await status()).json();
      assert.equal(receipt.status, "succeeded", name);
      assert.equal(receipt.sha256, saved.sha256, name);
      for (const method of ["GET", "HEAD"]) {
        const response = await file(method);
        assert.equal(response.status, 500, `${method} ${name}`);
        assert.equal(response.headers.get("content-disposition"), null);
        assert.match(response.headers.get("content-type"), /^text\/plain/);
        assert.match(response.headers.get("cache-control"), /no-store/);
        assert.equal(await response.text(), method === "GET" ? "Internal Server Error" : "");
      }
      change("csv = ?, bytes = ?", csv, saved.bytes);
    }

    await intact();
  });

  await asUser(bob, async ({ file }) => {
    assert.equal(hash("sha256", await (await file()).bytes()), other.sha256);
  });
});

test("a busy SQLite writer leaves the key available for retry", async (t) => {
  const { asUser, dir } = setup(t);
  await asUser(alice, async ({ put, status }) => {
    const writer = new DatabaseSync(join(dir, "first-export.sqlite"));
    try {
      writer.exec("BEGIN IMMEDIATE");
      const busy = await put("2026-11");
      assert.equal(busy.status, 503);
      assert.equal(busy.headers.get("retry-after"), "1");
    } finally {
      writer.close();
    }
    assert.equal((await status()).status, 404);
    assert.equal((await put("2026-11")).status, 202);
  });
});

test("the router never acknowledges work that the caller can roll back", async (t) => {
  const { asUser, work } = setup(t);
  await asUser(alice, async ({ db, put, status, file }) => {
    db.exec("BEGIN");
    try {
      const reply = await put("2026-11");
      assert.equal(reply.status, 503);
      assert.equal(reply.headers.get("retry-after"), "1");
      assert.equal((await status()).status, 503);
      assert.equal((await file()).status, 503);
    } finally {
      db.exec("ROLLBACK");
    }
    assert.equal((await status()).status, 404);
    assert.equal((await put("2026-11")).status, 202);
  });
  assert.equal(work().status, "succeeded");
  assert.equal(work().status, "idle");
});

test("the demo operator checks the saved month and leaves an older export pending", (t) => {
  const { dir } = setup(t);
  const id = hash("sha256", JSON.stringify(["demo", "november"]));
  const run = (...args) => JSON.parse(execFileSync(process.execPath, ["worker.mjs", ...args], {
    cwd: dir, env: {}, encoding: "utf8",
  }));
  const finish = () => JSON.parse(execFileSync(process.execPath, [
    fileURLToPath(new URL("finish-november.mjs", import.meta.url)),
  ], { cwd: join(dir, ".."), env: {}, stdio: "pipe", encoding: "utf8" }));
  run("request", "october", "2026-10");
  assert.throws(finish, /November is unconfirmed/);
  assert.deepEqual(run("summary"), { pending: 1, completed: 0 });
  run("request", id, "2026-11");
  const selected = finish();
  assert.equal(selected.id, id);
  assert.equal(selected.rows, 100_000);
  assert.deepEqual(finish(), selected);
  assert.deepEqual(run("summary"), { pending: 1, completed: 1 });
  assert.equal(run("status", "october").status, "pending");
});

test("the demo operator refuses the right key with another month", (t) => {
  const { dir } = setup(t);
  const id = hash("sha256", JSON.stringify(["demo", "november"]));
  execFileSync(process.execPath, ["worker.mjs", "request", id, "2026-12"], { cwd: dir, env: {} });
  assert.throws(() => execFileSync(process.execPath, [
    fileURLToPath(new URL("finish-november.mjs", import.meta.url)),
  ], { cwd: join(dir, ".."), env: {}, stdio: "pipe" }), /November is unconfirmed/);
  const status = execFileSync(process.execPath, ["worker.mjs", "status", id], { cwd: dir, env: {} });
  assert.deepEqual(JSON.parse(status), { id, month: "2026-12", status: "pending" });
});
