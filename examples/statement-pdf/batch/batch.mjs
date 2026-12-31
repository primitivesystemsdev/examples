import { hash } from "node:crypto";
import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import job from "../jobs/statements.ts";

const digest = (bytes) => hash("sha256", bytes);
const renderer = digest(readFileSync(new URL("../jobs/statements.ts", import.meta.url)));
const lock = digest(readFileSync(new URL("../package-lock.json", import.meta.url)));
const exclusive = { flag: "wx", mode: 0o600, flush: true };

function read(path) {
  const file = lstatSync(path);
  if (!file.isFile() || file.nlink !== 1 || file.size > 256 * 1024) throw Error("Unexpected batch file");
  return readFileSync(path);
}

// One private directory, one writer. Only the app can supply this ordered approval.
async function open(folder, loadApproved, create = false) {
  const json = JSON.stringify(await loadApproved());
  if (!json) throw Error("No approval");
  const { owner, revision, statements } = JSON.parse(json) ?? {};
  if (![owner, revision].every((s) => typeof s === "string" && s.trim()) ||
      !Array.isArray(statements) || !statements.length || statements.length > 200) {
    throw Error("Invalid batch approval");
  }
  const items = statements.map(job.input.parse);
  if (new Set(items.map((item) => item.account)).size !== items.length) throw Error("Repeated account");
  const recheck = async () => {
    if (JSON.stringify(await loadApproved()) !== json) throw Error("Approval changed");
  };

  const batch = digest(JSON.stringify([renderer, lock, json]));
  const manifest = join(folder, "batch.sha256");
  if (create) {
    mkdirSync(folder, { mode: 0o700 });
    writeFileSync(manifest, batch + "\n", exclusive);
  }
  if (!lstatSync(folder).isDirectory() || !read(manifest).equals(Buffer.from(batch + "\n"))) {
    throw Error("Wrong batch or renderer");
  }

  // Sort by position. A gap in the middle is a conflict, not a pending statement.
  const stem = (i) => `${String(i + 1).padStart(3, "0")}-${items[i].account}-`;
  const files = readdirSync(folder).filter((file) => file !== "batch.sha256").sort();
  if (files.length > items.length || files.some((file, i) => !file.startsWith(stem(i)))) {
    throw Error("Unexpected batch files");
  }
  // The filename binds these exact PDF bytes to this account and approval.
  const receipt = (i, pdf) => stem(i) + digest(batch + ":" + items[i].account + ":" + digest(pdf)) + ".pdf";
  function verified(i) {
    const pdf = read(join(folder, files[i]));
    if (receipt(i, pdf) !== files[i]) throw Error("Conflicting or incomplete PDF");
    return pdf;
  }
  return { items, files, verified, recheck, receipt };
}

export async function runBatch(folder, loadApproved, action, limit = 200) {
  if (!["start", "resume", "check"].includes(action) || !Number.isInteger(limit) || limit < 1 || limit > 200) {
    throw Error("Invalid batch request");
  }
  const { items, files, verified, recheck, receipt } = await open(folder, loadApproved, action === "start");
  const reused = files.length;
  for (let i = 0; i < reused; i++) verified(i);
  await recheck();
  let written = 0;
  if (action !== "check") {
    for (let i = reused; i < Math.min(items.length, reused + limit); i++) {
      let pdf;
      await job.run(items[i], {
        signal: new AbortController().signal,
        artifacts: {
          async put(name, bytes, type) {
            if (name !== "statements.pdf" || type !== "application/octet-stream" || pdf ||
                bytes.length > 256 * 1024) throw Error("Unexpected statement");
            pdf = Buffer.from(bytes);
            return { id: receipt(i, pdf) };
          },
          async commit(id) {
            if (!pdf || id !== receipt(i, pdf)) throw Error("Wrong statement");
            await recheck();
            writeFileSync(join(folder, id), pdf, exclusive);
            written++;
            return { id, committed: true };
          },
        },
      });
    }
  }
  return { total: items.length, reused, written, remaining: items.length - reused - written };
}

// A missing approved file is pending. Never save or render from this read.
export async function readStatement(folder, loadApproved, account) {
  const { items, files, verified, recheck } = await open(folder, loadApproved);
  const i = items.findIndex((item) => item.account === account);
  if (i === -1) throw Error("Unknown account");
  const pdf = i < files.length ? verified(i) : null;
  await recheck();
  return pdf;
}
