import { isUtf8 } from "node:buffer";
import { hash } from "node:crypto";
import { closeSync, constants, fstatSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";

type Pair = [number, number];
export type View = { bounds: [Pair, Pair]; source: string; from: number; until: number };
type Selection = View & { snapshot: string };
const maxBytes = 16 * 1024 * 1024;
export const maxPoints = 800;

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error("Check the map selection and original events snapshot.");
}

const label = (s: unknown) => typeof s === "string" && /^[a-zA-Z0-9_-]{1,40}$/.test(s);
const seconds = (n: number) => Number.isSafeInteger(n) && n >= 0;
const pair = (p: Pair) => Array.isArray(p) && p.length === 2 &&
  p.every(Number.isFinite) && Math.abs(p[1]) <= 90;

function validate({ bounds, source, from, until, snapshot }: Selection) {
  check(label(source) && seconds(from) && seconds(until) && from < until);
  check(typeof snapshot === "string" && /^[0-9a-f]{64}$/.test(snapshot));
  check(Array.isArray(bounds) && bounds.length === 2 && bounds.every(pair));
  const [[west, south], [east, north]] = bounds;
  check(south < north && Math.abs(west) <= 540 && Math.abs(east) <= 540);
  // Accept an unwrapped interval (170..190) or a dateline crossing (170..-170).
  check(west < east || (west > east && west <= 180 && east >= -180 && west - east < 360));
}

export function approvedBytes({ bounds, source, from, until }: View, snapshot: string) {
  const input = { bounds, source, from, until, snapshot };
  validate(input);
  return Buffer.from(JSON.stringify(input));
}

// The publisher closes this file before preparing the request. No client path.
function snapshotBytes() {
  const fd = openSync(new URL("./events.ndjson", import.meta.url), constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const stat = fstatSync(fd);
    check(stat.isFile() && stat.size > 0 && stat.size <= maxBytes);
    const bytes = Buffer.alloc(stat.size);
    for (let pos = 0; pos < bytes.length;) {
      const count = readSync(fd, bytes, pos, bytes.length - pos, pos);
      check(count > 0);
      pos += count;
    }
    check(fstatSync(fd).size === bytes.length && isUtf8(bytes));
    return bytes;
  } finally {
    closeSync(fd);
  }
}

// Compute once at publication time, outside the HTTP handler.
export function snapshotId() {
  return hash("sha256", snapshotBytes());
}

export function point(id: string, source: string, time: number, coordinates: Pair) {
  check(label(id) && label(source) && seconds(time) && pair(coordinates) && Math.abs(coordinates[0]) <= 180);
  // Normalize negative zero before the worker checks the JSON round trip.
  return {
    type: "Feature" as const, id,
    geometry: { type: "Point" as const, coordinates: [coordinates[0] + 0, coordinates[1] + 0] as Pair },
    properties: { source, time: time + 0 },
  };
}

export function exportEvents(input: Selection) {
  validate(input);
  const bytes = snapshotBytes();
  check(hash("sha256", bytes) === input.snapshot);
  const [[west, south], [east, north]] = input.bounds;
  const right = east < west ? east + 360 : east;
  // Both -180 and 180 can sit on a view edge at longitude -540 or 540.
  const copies = [-720, -360, 0, 360, 720];
  const inside = (longitude: number) => copies.some(offset =>
    west <= longitude + offset && longitude + offset <= right);
  const seen = new Set<string>();
  const features: ReturnType<typeof point>[] = [];
  let matched = 0;
  for (let start = 0; start < bytes.length;) {
    const lf = bytes.indexOf(10, start);
    const end = lf === -1 ? bytes.length : lf;
    check(end - start <= 1024 && seen.size < 150_000);
    const { id, source, time, lon, lat } = JSON.parse(bytes.toString("utf8", start, end));
    start = end + 1;
    const feature = point(id, source, time, [lon, lat]);
    check(!seen.has(id));
    seen.add(id);
    if (source !== input.source || time < input.from || time >= input.until) continue;
    if (lat < south || lat > north || !inside(lon)) continue;
    if (++matched <= maxPoints) features.push(feature);
  }
  // Never hand out a partial map. Count the entire selection even when it's too big.
  if (matched > maxPoints) return { matched };
  return { type: "FeatureCollection" as const, features };
}

if (import.meta.main) {
  const view = JSON.parse(readFileSync(new URL("./view.json", import.meta.url), "utf8"));
  const bytes = approvedBytes(view, snapshotId());
  writeFileSync(new URL("./approved.json", import.meta.url), bytes, { flag: "wx", mode: 0o600 });
}
