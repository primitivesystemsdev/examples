// Optional local adapter. Review this file and jobs/link-review.ts before setup.
import { hash } from "node:crypto";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

const source = new URL("./jobs/link-review.ts", import.meta.url);
const version = hash("sha256", readFileSync(source));

// The worker pins this module. Pin the imported calculation in the saved input too.
export async function review({ input, sourceDigest }) {
  if (sourceDigest !== version) throw new Error("Restore the original link review.");
  const { default: job } = await import("./jobs/link-review.ts");
  return job.run(job.input.parse(input), { signal: new AbortController().signal });
}

export async function localQueue() {
  const config = JSON.parse(readFileSync(new URL("./first-job-links/job.json", import.meta.url)));
  if (config.queue !== "first-job-links" || config.state !== "separate" ||
      config.spec !== "./queued.mjs#review" || config.sha256 !== hash("sha256", readFileSync(import.meta.filename)))
    throw new Error("Restore the original queue and source.");

  const { requestJobChecked, readJobStatusChecked, readJobResult } = await import("./first-job-links/client.mjs");
  const { input } = await import("./src/lib/notes.mjs");
  const bytes = Buffer.from(JSON.stringify({ input, sourceDigest: version }));

  function receipt(saved) {
    if (!saved.ok) {
      const error = new Error("Could not confirm the link review.");
      if (saved.outcome === "conflict") error.status = 409;
      throw error;
    }
    const { id, status } = saved.receipt;
    return { id, job: "link-review", versionId: version, status: status === "pending" ? "queued" : status };
  }

  const runs = {
    async create(name, { input: submitted, idempotencyKey }) {
      if (name !== "link-review" || !isDeepStrictEqual(submitted, input))
        throw new Error("Rebuild the app for this edition.");
      const id = "run_" + idempotencyKey.replaceAll("-", "");
      return receipt(await requestJobChecked(id, bytes));
    },
    async get(id) {
      const saved = await readJobStatusChecked(id, bytes);
      const run = receipt(saved);
      if (run.status !== "succeeded") return run;
      const output = await readJobResult(saved.receipt);
      if (!output.ok) throw new Error("Could not confirm the result.");
      return { ...run, output: output.value };
    },
  };
  // A different queue or calculation must leave the old session stale.
  return { client: { runs }, version, target: `sqlite/${config.sha256}/${version}`, label: "Local SQLite worker" };
}

if (import.meta.main) {
  const { serve } = await import("./serve.mjs");
  const app = await serve(await localQueue());
  console.log(`Open http://127.0.0.1:${app.address().port}/ for the local SQLite review.`);
}
