import assert from "node:assert/strict";
import test from "node:test";
import { compare } from "./compare.mjs";
import { resultCallback } from "./consumer.mjs";

test("a closed tab needs no further requests for the approved file to be checked", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw Error("network"); });
  const result = await compare("2026-11");
  assert.deepEqual(result, {
    accepted: 202, beforeRetry: 202, final: 200, otherOwner: 404,
    delay: 30, sends: 1, reads: 2, downloads: 1, writes: 1,
    summary: {
      status: "succeeded", rows: 100_000, bytes: 2_377_880,
      sha256: "0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e",
    },
  });
  assert.equal(fetch.mock.callCount(), 0);
});

test("a truncated file cannot produce a successful comparison", async () => {
  const truncate = ({ queue, jobs, store }) => {
    jobs.artifacts.downloadVerified = async () => new Uint8Array();
    return resultCallback({ queue, jobs, store });
  };
  await assert.rejects(compare("2026-11", truncate), /completed file did not verify/);
});

test("a pending run cannot silently lose the retry", async () => {
  const drop = () => async () => {};
  await assert.rejects(compare("2026-11", drop), /Expected a retry/);
});

test("reject an invalid month before building an export", async () => {
  for (const month of ["", "2026-13", "2026-1", "2026-01\n", "2026-00"]) {
    await assert.rejects(compare(month), /Expected YYYY-MM/);
  }
});
