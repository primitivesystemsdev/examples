// One synthetic upload on a fresh, private disk. No listener or network needed.
import { hash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import * as client from "./first-job/client.mjs";
import { initialize, finish, check } from "./uploads.mts";

const root = fileURLToPath(new URL("./sample-upload/", import.meta.url));
const ledger = join(root, "app.sqlite");
const input = Buffer.from("[[0, 1], [2, 2]]\n");
const ref = {
  owner: "demo",
  id: "0123456789abcdef0123456789abcdef",
  sha256: hash("sha256", input),
};

if (process.argv[2] === "save") {
  const { FileStore } = await import("@tus/file-store");
  const { Server } = await import("@tus/server");
  mkdirSync(root, { mode: 0o700 }); // Refuse a second save, even after a lost reply.
  const db = new DatabaseSync(ledger);
  try {
    initialize(db);
    const store = new FileStore({ directory: join(root, "files") });
    // Only this single, synthetic upload has a fixed ID. Keep fresh IDs on a real server.
    let finishes = 0;
    const server = new Server({
      path: "/files",
      datastore: store,
      namingFunction: () => ref.id,
      async onUploadFinish(_request, upload) {
        if (upload.id !== ref.id) throw new Error("Wrong upload.");
        await finish(db, client, store, ref);
        finishes++;
      },
    });

    // Pass a real tus creation-with-upload request to the handler without opening a port.
    const response = await server.handleWeb(new Request("http://localhost/files", {
      method: "POST",
      headers: {
        "Tus-Resumable": "1.0.0",
        "Upload-Length": String(input.length),
        "Content-Type": "application/offset+octet-stream",
        "Content-Length": String(input.length),
      },
      body: input,
    }));
    if (response.status !== 201 || response.headers.get("Upload-Offset") !== String(input.length)) {
      throw new Error("Upload failed. Keep the files and run check.");
    }
    // A client that missed the final reply can send an empty PATCH at the same offset.
    const repeat = await server.handleWeb(new Request("http://localhost/files/" + ref.id, {
      method: "PATCH",
      headers: {
        "Tus-Resumable": "1.0.0",
        "Upload-Offset": String(input.length),
        "Content-Type": "application/offset+octet-stream",
        "Content-Length": "0",
      },
    }));
    if (repeat.status !== 204 || repeat.headers.get("Upload-Offset") !== String(input.length) ||
        finishes !== 2) {
      throw new Error("Expected two finish calls. Keep the files and run check.");
    }
    console.log(JSON.stringify(await check(db, client, ref)));
  } finally {
    db.close();
  }
} else if (process.argv[2] === "check") {
  const db = new DatabaseSync(ledger, { readOnly: true });
  try {
    console.log(JSON.stringify(await check(db, client, ref)));
  } finally {
    db.close();
  }
} else {
  throw new Error("Use save once for a new upload, then check.");
}
