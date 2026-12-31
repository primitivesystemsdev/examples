import { access, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { defineTasks, jobs, task } from "@farm.js/jobs";
import { postgresReports } from "./runtime.mjs";

async function main(action) {
  if (process.argv.length !== 3 || !["save", "check", "work"].includes(action)) {
    throw new Error("Use node report.mjs save, check or work.");
  }

  const directory = ".report-db";
  if (action === "save") {
    // Refuse a second save, even if the first process lost the reply.
    await mkdir(directory, { mode: 0o700 });
  } else {
    await access(join(directory, "PG_VERSION"));
  }

  const db = new PGlite(directory);
  try {
    const reports = postgresReports(db);
    const tasks = defineTasks({
      statement: task({
        run({ cents }) {
          return { rows: cents.length, totalCents: cents.reduce((sum, value) => sum + value, 0) };
        },
      }),
    });
    jobs({ runtime: reports.runtime, tasks });

    const key = "march-v1";
    const input = { cents: [125, 250, -50] };
    if (action === "save") {
      const schema = import.meta.resolve(
        "@primitivesystemsdev/first-worker/examples/postgres-worker/schema.sql",
      );
      await db.exec(await readFile(new URL(schema), "utf8"));
      await reports.save("statement", input, key); // Deliberately discard the handle.
      console.log("Check the original request with node report.mjs check.");
    } else if (action === "check") {
      console.log(key, await reports.check("statement", input, key));
    } else {
      await reports.workSaved("statement", input, key);
      console.log("Worker stopped. Run node report.mjs check for the outcome.");
    }
  } finally {
    await db.close();
  }
}

try {
  await main(process.argv[2]);
} catch (error) {
  if (error.code === "EEXIST") {
    console.error("Directory already exists. Recover with node report.mjs check.");
  } else if (error.code === "ENOENT") {
    console.error("Database missing. Check the original directory before saving anything.");
  } else {
    console.error(error.message);
    if (process.argv[2] === "save") console.error("Run node report.mjs check. Do not resubmit.");
  }
  process.exitCode = 1;
}
