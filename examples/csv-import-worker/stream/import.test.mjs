import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { closeSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readSync, renameSync, rmSync, statSync, writeFileSync, writeSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { fileURLToPath } from "node:url";

function fixture(t) {
  // Stay beneath stream/ to use the optional parser only in this test fixture.
  const cwd = mkdtempSync(join(import.meta.dirname, ".trial-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, "stream"));
  for (const name of ["../app.mjs", "../invoices.mjs", "../stage.mjs", "approval.mjs", "import.mjs", "sample.mjs"]) {
    copyFileSync(new URL(name, import.meta.url), join(cwd, "stream", name));
  }
  function run(args, exit = 0) {
    const result = spawnSync(process.execPath, args, { cwd, env: {}, encoding: "utf8", timeout: 30_000 });
    assert.ifError(result.error);
    assert.equal(result.status, exit, result.stderr);
    if (args[1] === "preview") assert.doesNotMatch(result.stdout + result.stderr, /PRIVATE|98765432/);
    if (exit) assert.equal(result.stdout, "");
    return exit ? result.stderr : result.stdout;
  }
  const cli = fileURLToPath(new URL("../../first-worker.mjs", import.meta.url));
  run([cli, "--init", "--from", "./invoices.mjs#parseInvoices"]);
  return { cwd, run };
}

test("resume by record and replay a batch committed before its checkpoint", t => {
  const { cwd, run } = fixture(t);
  run(["stream/sample.mjs"]);
  const file = join(cwd, "stream/demo.csv");
  const size = statSync(file).size;
  assert(size > 128 * 1024);
  const job = (command, ...flags) => JSON.parse(run(["stream/import.mjs", command, "demo", ...flags]));
  const checkpoint = join(cwd, "stream/progress.sqlite");
  for (const command of ["check", "work"]) {
    assert.match(run(["stream/import.mjs", command, "demo"], 1), /progress\.sqlite/);
    assert.equal(existsSync(checkpoint), false);
  }
  const pending = job("request");
  assert.deepEqual(pending, { id: "demo", status: "pending", rows: 0, offset: 0, size });
  assert.deepEqual(job("check"), pending);
  assert.deepEqual(job("preview"), { status: "previewed", rows: 1001 });
  const first = job("work", "--once");
  assert.equal(first.rows, 500);
  assert.equal(first.status, "partial");
  assert.deepEqual(job("preview"), { status: "previewed", rows: 1001 });
  assert.deepEqual(job("status"), first);

  const billing = join(cwd, "billing.sqlite");
  const backup = join(cwd, "first.sqlite");
  function unconfirmed() {
    for (const command of ["status", "check", "request", "work"]) {
      assert.match(run(["stream/import.mjs", command, "demo"], 1), /Cannot confirm earlier imports/);
    }
  }
  renameSync(billing, backup);
  unconfirmed();
  assert.equal(existsSync(billing), false);
  copyFileSync(backup, billing);
  assert.deepEqual(job("status"), first);
  assert.deepEqual(job("check"), first);

  const fd = openSync(file, "r+");
  try {
    const next = Buffer.alloc(9);
    readSync(fd, next, 0, next.length, first.offset);
    assert.equal(next.toString(), '"WEB-501"');
    // Same length, changed prefix before the resume offset.
    writeSync(fd, "I", 0);
    assert.match(run(["stream/import.mjs", "check", "demo"], 1), /Snapshot changed/);
    assert.match(run(["stream/import.mjs", "work", "demo"], 1), /Snapshot changed/);
    assert.deepEqual(job("status"), first);
    writeSync(fd, "i", 0);
  } finally {
    closeSync(fd);
  }

  const progress = new DatabaseSync(join(cwd, "stream/progress.sqlite"));
  try {
    progress.exec("CREATE TRIGGER interrupt BEFORE UPDATE ON uploads BEGIN SELECT RAISE(ABORT,'stop'); END");
    run(["stream/import.mjs", "work", "demo"], 1);
    assert.deepEqual(job("status"), first);
    progress.exec("DROP TRIGGER interrupt");
  } finally {
    progress.close();
  }
  const interrupted = new DatabaseSync(billing, { readOnly: true });
  try {
    assert.equal(interrupted.prepare("SELECT count(*) n FROM invoices").get().n, 1000);
  } finally {
    interrupted.close();
  }
  assert.equal(job("work", "--once").rows, 1000);
  // A stale backup has this upload's first receipt but not the second.
  const current = join(cwd, "current.sqlite");
  renameSync(billing, current);
  copyFileSync(backup, billing);
  unconfirmed();
  renameSync(current, billing);
  const db = new DatabaseSync(billing, { readOnly: true });
  try {
    assert.equal(db.prepare("SELECT count(*) n FROM invoices").get().n, 1000);
    const done = { id: "demo", status: "imported", rows: 1001, offset: size, size };
    assert.deepEqual(job("work"), done);
    assert.deepEqual(job("status"), done);
    assert.deepEqual(job("check"), done);
    assert.deepEqual(job("work"), done);
    assert.equal(db.prepare("SELECT count(*) n FROM imports").get().n, 3);
    let n = 0;
    for (const row of db.prepare("SELECT * FROM invoices ORDER BY rowid").iterate()) {
      assert.equal(row.invoice_id, `WEB-${++n}`);
      assert.equal(row.amount_cents, n);
    }
    assert.equal(n, 1001);
    writeFileSync(join(cwd, "stream/bad.csv"), 'invoice_id,amount_cents\n"X\nY",25\n');
    run(["stream/import.mjs", "request", "bad"]);
    assert.match(run(["stream/import.mjs", "work", "bad"], 1), /Invalid data record 1/);
    assert.equal(db.prepare("SELECT count(*) n FROM invoices").get().n, n);
  } finally {
    db.close();
  }
  renameSync(billing, current);
  unconfirmed();
  assert.equal(existsSync(billing), false);
});

test("preview checks the whole saved file without applying or echoing fields", t => {
  const { cwd, run } = fixture(t);
  const progress = join(cwd, "stream/progress.sqlite");
  const preview = (id, exit) => run(["stream/import.mjs", "preview", id], exit);
  preview("missing", 1);
  assert.equal(existsSync(progress), false);

  const header = "invoice_id,amount_cents,note\r\n";
  const row = i => `"PRIVATE-${i}","98765432","café, ""quoted""\r\nPRIVATE"\r\n`;
  const prefix = header + Array.from({ length: 5000 }, (_, i) => row(i + 1)).join("");
  for (const [id, csv, failure] of [
    ["clean", prefix + row(5001)],
    ["repeat", prefix + row(1), /data record 5001.*data record 1\./],
    ["same", header + row(5) + row(5), /data record 2.*data record 1\./],
    ["bad", header + row(1) + "PRIVATE,01,note", /Invalid data record 2/],
    ["quote", header + row(1) + 'PRIVATE,1,PRIVATE"oops', /Invalid CSV at data record 2/],
    ["broken", header + row(1) + 'PRIVATE,1,"PRIVATE', /Invalid CSV at data record 2/],
  ]) {
    const path = join(cwd, "stream", id + ".csv");
    writeFileSync(path, csv);
    run(["stream/import.mjs", "request", id]);
    const before = readFileSync(progress);
    if (failure) assert.match(preview(id, 1), failure);
    else {
      assert.deepEqual(JSON.parse(preview(id)), { status: "previewed", rows: 5001 });
      writeFileSync(path, csv.replace("98765432", "98765431"));
      assert.match(preview(id, 1), /Snapshot changed/);
    }
    assert.deepEqual(readFileSync(progress), before);
  }
  assert.equal(existsSync(join(cwd, "first-job/requests.sqlite")), false);
  assert.equal(existsSync(join(cwd, "billing.sqlite")), false);
});

test("preview can check existing billing before work starts", t => {
  const { cwd, run } = fixture(t);
  const billing = join(cwd, "billing.sqlite");
  const progress = join(cwd, "stream/progress.sqlite");
  const worker = join(cwd, "first-job");
  const parked = join(cwd, "parked");
  const job = (command, id, ...flags) => JSON.parse(run(["stream/import.mjs", command, id, ...flags]));
  const refused = id => run(["stream/import.mjs", "preview", id, "--check-billing"], 1);
  function stage(id, first, count) {
    const rows = Array.from({ length: count }, (_, i) => `PRIVATE-${first + i},98765432\n`);
    writeFileSync(join(cwd, "stream", id + ".csv"), "invoice_id,amount_cents\n" + rows.join(""));
    job("request", id);
  }

  stage("conflict", 1, 600);
  assert.match(refused("conflict"), /Cannot read billing\.sqlite/);
  assert.equal(existsSync(billing), false);
  assert.equal(existsSync(join(worker, "requests.sqlite")), false);

  stage("old", 501, 1);
  assert.equal(job("work", "old").status, "imported");
  stage("clean", 601, 501);
  const invoices = readFileSync(billing);
  const uploads = readFileSync(progress);

  // Preview must not need the worker or recreate its queue.
  renameSync(worker, parked);
  assert.deepEqual(job("preview", "conflict"), { status: "previewed", rows: 600 });
  assert.match(refused("conflict"), /Data record 501 is already in billing\. Check existing receipts/);
  assert.deepEqual(job("preview", "clean", "--check-billing"), { status: "previewed", rows: 501, billingChecked: true });
  assert.deepEqual(readFileSync(billing), invoices);
  for (const unreadable of ["", "not a database"]) {
    writeFileSync(billing, unreadable);
    assert.match(refused("clean"), /Cannot read billing\.sqlite/);
    assert.equal(readFileSync(billing, "utf8"), unreadable);
  }
  writeFileSync(billing, invoices);
  assert.deepEqual(readFileSync(progress), uploads);
  assert.equal(existsSync(worker), false);
  renameSync(parked, worker);

  // Billing can be ahead of a checkpoint that still says pending.
  const db = new DatabaseSync(progress);
  try {
    db.exec("CREATE TRIGGER stop BEFORE UPDATE ON uploads BEGIN SELECT RAISE(ABORT,'stop'); END");
    run(["stream/import.mjs", "work", "clean", "--once"], 1);
    db.exec("DROP TRIGGER stop");
  } finally {
    db.close();
  }
  assert.equal(job("check", "clean").status, "pending");
  assert.match(refused("clean"), /Data record 1 is already in billing/);

  assert.equal(job("work", "clean", "--once").status, "partial");
  const committed = readFileSync(billing);
  const checkpoint = readFileSync(progress);
  assert.match(refused("clean"), /Work already started/);
  assert.deepEqual(readFileSync(billing), committed);
  assert.deepEqual(readFileSync(progress), checkpoint);
});

test("retry one approved range after a lost reply or a missed checkpoint", t => {
  const { cwd, run } = fixture(t);
  const source = join(cwd, "private invoices.csv");
  const csv = "invoice_id,amount_cents,note\r\n" + Array.from({ length: 501 },
    (_, i) => `PRIVATE-${i},125,"café, paid\r\nby card"\r\n`).join("");
  writeFileSync(source, csv);
  const step = (action, ...args) => ["stream/approval.mjs", action, "apr", source, ...args];
  const start = JSON.parse(run(step("prepare")));
  assert.deepEqual(start, { id: "apr", status: "pending", rows: 0, total: 501, approval: "apr:0:500" });
  const first = step("approve", start.approval);
  assert.match(run(step("approve", "apr:500:501"), 1), /does not match/);
  assert.equal(existsSync(join(cwd, "billing.sqlite")), false);

  // The invoice transaction succeeds. The process cannot save its progress.
  const db = new DatabaseSync(join(cwd, "stream/progress.sqlite"));
  try {
    db.exec("CREATE TRIGGER stop BEFORE UPDATE ON uploads BEGIN SELECT RAISE(ABORT,'stop'); END");
    assert.match(run(first, 1), /unconfirmed/);
    db.exec("DROP TRIGGER stop");
  } finally {
    db.close();
  }
  const billing = join(cwd, "billing.sqlite");
  const committed = readFileSync(billing);
  run(first); // Recover the receipt but lose the reply.
  const partial = { id: "apr", status: "partial", rows: 500 };
  assert.deepEqual(JSON.parse(run(first)), partial);
  assert.deepEqual(JSON.parse(run(step("check"))), partial);
  assert.match(run(step("approve", "apr:0:499"), 1), /does not match/);
  assert.deepEqual(readFileSync(billing), committed);
  const next = JSON.parse(run(step("review")));
  assert.deepEqual(next, { ...partial, total: 501, approval: "apr:500:501" });
  writeFileSync(source, csv.replace("125", "126"));
  const last = step("approve", next.approval);
  assert.doesNotMatch(run(last, 1), /PRIVATE|private invoices|125/);
  assert.deepEqual(readFileSync(billing), committed);
  writeFileSync(source, csv);
  assert.deepEqual(JSON.parse(run(last)), { id: "apr", status: "imported", rows: 501 });
  const final = new DatabaseSync(billing, { readOnly: true });
  try {
    assert.equal(final.prepare("SELECT count(*) n FROM imports").get().n, 2);
    assert.equal(final.prepare("SELECT count(*) n FROM invoices").get().n, 501);
  } finally {
    final.close();
  }
});
