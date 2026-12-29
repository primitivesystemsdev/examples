// One trusted operator, local regular files, and a private checkout on a disk with hard links.
import { createHash, randomUUID } from "node:crypto";
import { closeSync, constants, fstatSync, linkSync, openSync, readSync, unlinkSync, writeFileSync } from "node:fs";

// Use the same bounded read to stage an upload and to check it again after an interruption.
function scan(path, output) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd, { bigint: true });
    if (!stat.isFile() || !stat.size || stat.size > 64n * 1024n * 1024n) throw Error();
    const decoder = new TextDecoder("utf-8", { fatal: true });
    const digest = createHash("sha256");
    const buffer = Buffer.alloc(64 * 1024);
    let left = Number(stat.size);
    while (left) {
      const count = readSync(fd, buffer, 0, Math.min(left, buffer.length), null);
      if (!count) throw Error();
      const chunk = buffer.subarray(0, count);
      decoder.decode(chunk, { stream: true });
      digest.update(chunk);
      if (output !== undefined) writeFileSync(output, chunk);
      left -= count;
    }
    decoder.decode();
    if (fstatSync(fd, { bigint: true }).ctimeNs !== stat.ctimeNs) throw Error();
    return digest.digest("hex");
  } finally {
    closeSync(fd);
  }
}

function stage(source, target) {
  const tmp = new URL(`./stream/.upload-${randomUUID()}.csv`, import.meta.url);
  const fd = openSync(tmp, "wx", 0o600);
  try {
    try {
      scan(source, fd);
    } finally {
      closeSync(fd);
    }
    linkSync(tmp, target); // Publish only a complete copy. Never replace an existing name.
  } finally {
    unlinkSync(tmp);
  }
}

const [id, source, flag, ...extra] = process.argv.slice(2);
if (!/^[a-z0-9_-]{1,48}$/.test(id ?? "") || !source || (flag !== undefined && flag !== "--verify") || extra.length) {
  console.error("Use node stage.mjs ID FILE [--verify].");
  process.exitCode = 1;
} else {
  const target = new URL(`./stream/${id}.csv`, import.meta.url);
  try {
    if (flag) {
      if (scan(source) !== scan(target)) throw Error();
    } else {
      stage(source, target);
    }
    console.log(JSON.stringify({ id, status: flag ? "matches" : "staged" }));
  } catch (error) {
    console.error(error.code === "EEXIST"
      ? "Upload name already exists. Check the original file with --verify."
      : "Upload unconfirmed. Check the ID, original file, size and private folder.");
    process.exitCode = 1;
  }
}
