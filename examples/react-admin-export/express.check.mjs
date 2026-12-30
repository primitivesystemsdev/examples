// Optional local check. Run from a folder where Express 5 is installed.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { reportMethods } from "./express-provider.mjs";
import { postsPage, reopen } from "./mui/report.mjs";
import { checkListExport } from "./provider.mjs";

const require = createRequire(join(process.cwd(), "package.json"));
const express = require("express");
assert.match(require("express/package.json").version, /^5\./, "Express 5 is required.");

const root = mkdtempSync(join(tmpdir(), "posts-express-"));
function run(args, input) {
  return execFileSync(process.execPath, args, {
    cwd: root, encoding: "utf8", input, timeout: 30_000,
  });
}

// Match the key and exact JSON bytes from route.mjs.
function report(action, owner) {
  const key = `published-v1.${owner}.2026-11.DESC`;
  const input = JSON.stringify({ month: "2026-11", order: "DESC" });
  return JSON.parse(run(["first-job/worker.mjs", action, key], input));
}

let server;
try {
  for (const file of ["posts.mjs", "route.mjs", "express.mjs"]) {
    copyFileSync(new URL(file, import.meta.url), join(root, file));
  }
  const cli = fileURLToPath(new URL("../first-worker.mjs", import.meta.url));
  run([cli, "--init", "--from", "./posts.mjs#exportPosts"]);
  report("request", "neighbor"); // The targeted worker must leave this pending.

  // Stands in for the app's session, shared by the page and the server.
  let session = { owner: "demo", view: "view-1" };
  const currentView = () => session.view;
  const received = [];
  const { postReports } = await import(pathToFileURL(join(root, "express.mjs")));
  const app = express();
  const trial = randomUUID();
  app.use((req, res, next) => {
    if (req.get("X-Local-Trial") !== trial) return res.sendStatus(404);
    received.push(`${req.method} ${req.get("X-Report-View")}`);
    res.set("Connection", "close"); // No idle socket can expire while the worker blocks.
    next();
  });
  app.use("/reports", postReports(async () => session));
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;

  const statuses = [];
  async function send(path, init) {
    const response = await fetch(new URL(path, origin), {
      ...init, headers: { ...init.headers, "X-Local-Trial": trial },
      signal: AbortSignal.timeout(10_000),
    });
    statuses.push(response.status);
    return response;
  }
  async function loseReply(path, init) {
    await (await send(path, init)).arrayBuffer();
    throw new Error("Lost reply");
  }

  // The server saves the report, but the page loses the POST and automatic GET replies.
  const { id, params } = postsPage(reopen("posts-2026-11-DESC"));
  const original = reportMethods(loseReply, currentView);
  await assert.rejects(original.requestExport("posts", params), /Lost reply/);
  assert.deepEqual(statuses, [202, 202]);

  // After an account switch, the old provider sends nothing and a new one finds nothing.
  session = { owner: "other", view: "view-2" };
  await assert.rejects(original.getExport(id), /Account changed/);
  await assert.rejects(reportMethods(send, currentView).getExport(id), /unconfirmed/);

  // Back in the original account, the list query alone finds the saved report.
  session = { owner: "demo", view: "view-3" };
  const reopened = reportMethods(send, currentView);
  assert.deepEqual(await checkListExport(reopened, "posts", params), {
    id, job: { status: "pending" },
  });
  assert.equal(report("work-checked", "demo").status, "succeeded");
  const { job } = await checkListExport(reopened, "posts", params);
  assert.equal(job.status, "succeeded");

  const rows = Array.from({ length: 1001 }, (_, index) => {
    const postId = 1001 - index;
    return `${postId},Post ${postId},2026-11`;
  });
  assert.deepEqual(job.csv.split("\r\n"), ["id,title,month", ...rows]);
  assert.deepEqual(received, [
    "POST view-1", "GET view-1", "GET view-2", "GET view-3", "GET view-3",
  ]);
  assert.deepEqual(statuses, [202, 202, 503, 202, 200]);
  assert.deepEqual(JSON.parse(run(["first-job/worker.mjs", "summary"])), {
    pending: 1, completed: 1,
  });
} finally {
  if (server?.listening) {
    const closed = new Promise(resolve => server.close(resolve));
    server.closeAllConnections();
    await closed;
  }
  rmSync(root, { recursive: true, force: true });
}
console.log("Express 5: 1 POST, 4 GETs. Recovered 1,001 rows after losing both replies.");
