// Test the helper with a fake client in a temporary directory. The real queue is never touched.
import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";
import type { Approved } from "./saved-report.mts";

const dir = await mkdtemp(join(tmpdir(), "saved-report-"));
after(() => rm(dir, { recursive: true, force: true }));
const helper = join(dir, "saved-report.mts");
const client = join(dir, "first-job", "client.mjs");
await mkdir(join(dir, "first-job"));
await copyFile(new URL("./saved-report.mts", import.meta.url), helper);
await writeFile(client, `
export const fake = {};
export const readJobStatusChecked = (...args) => fake.status(...args);
export const readJobResult = (...args) => fake.result(...args);
`);
const { fake } = await import(pathToFileURL(client).href);
const { readSavedReport }: typeof import("./saved-report.mts") =
  await import(pathToFileURL(helper).href);

const id = "report-1";
const text = '{"region":"São Paulo"}';
const report = { region: "São Paulo", requests: 20, p95Ms: 260, overBudget: 2 };
const receipt = { id, status: "succeeded", bytes: 72, sha256: "0".repeat(64) };
const done = { ok: true, receipt };
const unknown = { ok: false, outcome: "unknown" };
const approved = (): Approved => ({ id, input: Buffer.from(text) });
const loads = (...values: (Approved | null)[]) => async () => values.shift() ?? null;

function useClient(status: unknown, result: unknown = { ok: true, value: report }) {
  const calls: unknown[] = [];
  fake.status = async (id: string, input: Uint8Array) => {
    calls.push(["status", id, Buffer.from(input).toString()]);
    return status;
  };
  fake.result = async (receipt: unknown) => {
    calls.push(["result", receipt]);
    return result;
  };
  return calls;
}

test("returns a report after confirming the original bytes", async () => {
  const calls = useClient(done);
  assert.deepEqual(await readSavedReport(loads(approved(), approved())), { state: "succeeded", report });
  assert.deepEqual(calls, [["status", id, text], ["result", receipt]]);
});

test("does not read a pending result", async () => {
  const calls = useClient({ ok: true, receipt: { id, status: "pending" } });
  assert.deepEqual(await readSavedReport(loads(approved(), approved())), { state: "pending" });
  assert.equal(calls.length, 1);
});

test("hides unconfirmed jobs and unreadable results", async () => {
  for (const [status, result] of [
    [unknown],
    [{ ok: false, outcome: "conflict" }],
    [{ ok: true, receipt: { ...receipt, id: "report-2" } }],
    [done, unknown],
  ]) {
    useClient(status, result);
    assert.deepEqual(await readSavedReport(loads(approved(), approved())), { state: "unavailable" });
  }
});

test("rejects values that report.ts cannot return", async () => {
  for (const value of [
    null, [], { ...report, id }, { ...report, region: " " },
    { ...report, requests: 0 }, { ...report, requests: 2 ** 53 },
    { ...report, p95Ms: -1 }, { ...report, p95Ms: Infinity },
    { ...report, overBudget: 21 }, { ...report, overBudget: 0.5 },
  ]) {
    useClient(done, { ok: true, value });
    assert.deepEqual(await readSavedReport(loads(approved(), approved())), { state: "unavailable" });
  }
});

test("denies access before reading and at delivery", async () => {
  const calls = useClient(done);
  assert.deepEqual(await readSavedReport(loads(null)), { state: "denied" });
  assert.equal(calls.length, 0);
  assert.deepEqual(await readSavedReport(loads(approved(), null)), { state: "denied" });
});

test("hides the report when the approved request changes", async () => {
  useClient(done);
  for (const changed of [
    { ...approved(), id: "report-2" },
    { ...approved(), input: Buffer.from(`${text} `) },
  ]) {
    assert.deepEqual(await readSavedReport(loads(approved(), changed)), { state: "unavailable" });
  }

  // Changing a shared buffer during the read must not change the original copy.
  const shared = approved();
  fake.result = async () => {
    shared.input[0] = 0;
    return { ok: true, value: report };
  };
  assert.deepEqual(await readSavedReport(async () => shared), { state: "unavailable" });
});

test("hides callback and client errors", async () => {
  useClient(done);
  const fail = async () => { throw new Error(`private ${id}`); };
  assert.deepEqual(await readSavedReport(fail), { state: "unavailable" });

  let calls = 0;
  const failAtDelivery = async () => calls++ ? fail() : approved();
  assert.deepEqual(await readSavedReport(failAtDelivery), { state: "unavailable" });

  fake.status = fail;
  assert.deepEqual(await readSavedReport(loads(approved(), approved())), { state: "unavailable" });
});
