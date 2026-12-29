// One synthetic month, two independent request lifecycles. No SDK or network.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { buildExport } from "../first-export/worker.mjs";
import { resultCallback, scheduleCheck } from "./consumer.mjs";
import { resultStatus } from "./status.mjs";

const validMonth = month => typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month);

export async function compare(month, callback = resultCallback) {
  if (!validMonth(month)) throw new Error("Expected YYYY-MM.");

  // In the inline case the caller waits for these bytes.
  const { csv, rows } = buildExport(month);
  const bytes = Buffer.from(csv);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const inline = { status: "succeeded", rows, bytes: bytes.length, sha256 };

  // In the queued case the app has already saved an approved run. Reuse the
  // synthetic bytes as its eventual output. There is no submission method.
  const project = { workspaceId: "ws_" + "a".repeat(32), projectId: "prj_" + "b".repeat(32) };
  const row = Object.freeze({ ...project, month, ticket: "approval-17", owner: "alice",
    runId: "run_" + "d".repeat(32), versionId: "ver_" + "c".repeat(32) });
  const file = { id: "art_" + "f".repeat(32), name: "export.csv", contentType: "text/csv",
    size: bytes.length, digest: sha256 };
  let ready = false, reads = 0, downloads = 0, writes = 0, summary;
  const jobs = {
    async me() { return { ...project, environment: "development", scopes: ["read"] }; },
    runs: {
      async get(id) {
        assert.equal(id, row.runId);
        reads++;
        const run = { id, versionId: row.versionId, job: "csv-export" };
        return ready
          ? { ...run, status: "succeeded", finishedAt: "2026-12-01T00:00:00Z",
            output: { artifactId: file.id }, artifacts: [file] }
          : { ...run, status: "running" };
      },
    },
    artifacts: {
      async downloadVerified(selected) {
        assert.equal(selected.id, file.id);
        downloads++;
        return bytes;
      },
    },
  };

  // One immutable approval. The SDK test uses SQL for the conditional write.
  const store = {
    open(ticket) { return ticket === row.ticket && !summary ? row : null; },
    finishIfCurrent(opened, result) {
      if (opened !== row || summary) return 0;
      summary = result;
      return ++writes;
    },
    readForOwner(ticket, owner) {
      if (ticket !== row.ticket || owner !== row.owner) return null;
      return { ticket, owner, approvedOwner: row.owner, summary: summary ?? null };
    },
  };
  async function status(owner) {
    const GET = resultStatus({ currentUserId: async () => owner, store });
    const response = await GET(new Request("https://app.invalid/api/exports/" + row.ticket),
      { params: Promise.resolve({ ticket: row.ticket }) });
    if (response.status === 200) assert.deepEqual(await response.json(), inline);
    return response.status;
  }

  let message, topicName, sends = 0;
  const queue = {
    async send(topic, body, options) {
      sends++;
      assert.equal(topic, "csv-results");
      assert.equal(options.idempotencyKey, row.ticket);
      assert.deepEqual(body, { ticket: row.ticket });
      topicName = topic;
      message = structuredClone(body);
    },
    handleCallback(handler, { retry }) {
      return async () => {
        try { await handler(message, { topicName }); }
        catch (error) { return retry(error).afterSeconds; }
      };
    },
  };

  await scheduleCheck(queue, row.ticket);
  const deliver = callback({ queue, jobs, store });
  const accepted = await status("alice"); // The caller closes the tab here.
  assert.deepEqual([sends, reads, downloads, writes], [1, 0, 0, 0]);
  const delay = await deliver();
  assert.equal(delay, 30, "Expected a retry for the unfinished run.");
  assert.deepEqual([reads, downloads, writes], [1, 0, 0]);
  ready = true;
  const beforeRetry = await status("alice"); // Reading app status never drives delivery.
  assert.equal(await deliver(), undefined, "The completed file did not verify.");
  assert.equal(await status("alice"), 200, "No summary after the retry.");
  assert.equal(await deliver(), undefined, "The duplicate was not acknowledged.");
  const final = await status("alice");
  const otherOwner = await status("bob");
  assert.deepEqual([accepted, beforeRetry, final, otherOwner], [202, 202, 200, 404]);
  assert.deepEqual([sends, reads, downloads, writes], [1, 2, 1, 1]);
  assert.deepEqual(summary, inline);
  return { accepted, beforeRetry, final, otherOwner, delay, sends, reads, downloads, writes, summary };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !validMonth(args[0])) {
    console.error("Usage: node compare.mjs YYYY-MM");
    process.exitCode = 2;
  } else {
    const result = await compare(args[0]);
    console.log(`Inline: ${result.summary.rows} rows, ${result.summary.bytes} bytes.`);
    console.log(`Simulated app: tab closed after ${result.accepted}. Retry in ${result.delay}s. Before retry: ${result.beforeRetry}.`);
    console.log(`After retry and redelivery: ${result.final}. Downloads: ${result.downloads}. Writes: ${result.writes}. Other owner: ${result.otherOwner}.`);
    console.log(`Same CSV SHA-256: ${result.summary.sha256}`);
  }
}
