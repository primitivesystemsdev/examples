import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { estimate } from "./report.ts"
import { firstWorker } from "./roles.mjs"

const config = { supported: true, deploymentId: "demo", updatedAt: "2026-12-01T00:00:00.000Z", roles: [] }
const change = firstWorker(config)
assert.equal(change.expectedDeploymentId, config.deploymentId)
assert.equal(change.expectedUpdatedAt, config.updatedAt)
assert.deepEqual(config.roles, [])
for (const invalid of [{ supported: false }, { deploymentId: null }, { updatedAt: "" }, { roles: change.roles }]) {
  assert.throws(() => firstWorker({ ...config, ...invalid }))
}
const [role] = change.roles
assert.equal(role.singleton, true)
assert.equal(role.stopGracePeriod, "120s")
assert.equal(role.health.kind, "exec")
assert.equal(role.command, "exec node first-job/worker.mjs serve --timeout-ms 90000")
assert.equal(role.health.command, "node first-job/worker.mjs summary")
const expected = { jobs: 5, maxWaitMs: 17000, late: 2, lastFinishMs: 46000 }
const sample = readFileSync(new URL("./sample.json", import.meta.url))
assert.deepEqual(estimate(JSON.parse(sample)), expected)
assert.throws(() => estimate({ arrivals: [10, 0], durations: [1, 2], deadlineMs: 5 }))

// Copy code only. The test never opens, copies or deletes the original queue.
const root = mkdtempSync(join(tmpdir(), "openship-report-"))
function image(name) {
  const dir = join(root, name)
  mkdirSync(join(dir, "first-job"), { recursive: true })
  for (const path of [
    "server.mjs", "report.ts", "sample.json", "first-job/job.json", "first-job/client.mjs",
    "first-job/check-job-input.mjs", "first-job/worker.mjs", "first-job/_serve.mjs",
  ]) copyFileSync(join(import.meta.dirname, path), join(dir, path))
  return dir
}
const state = dir => join(dir, "first-job", "state")
const read = async (dir, method = "GET", url = "/report") =>
  (await import(pathToFileURL(join(dir, "server.mjs")))).route(method, url)
function run(cwd, args, input, expectedError) {
  const child = spawnSync(process.execPath, ["--max-old-space-size=32", "--v8-pool-size=1", ...args], {
    cwd, input, encoding: "utf8", env: {}, timeout: 15000,
  })
  assert.ifError(child.error)
  assert.equal(child.signal, null)
  if (expectedError) {
    assert.notEqual(child.status, 0)
    assert.match(child.stderr, expectedError)
  } else {
    assert.equal(child.status, 0, child.stderr)
    return child.stdout
  }
}
const summary = dir => JSON.parse(run(dir, role.health.command.split(" ").slice(1)))

try {
  const plan = [join(import.meta.dirname, "roles.mjs"), "change.json"]
  run(root, plan, JSON.stringify({ ...config, roles: change.roles }), /No plan written/)
  run(root, plan, JSON.stringify(config))
  run(root, plan, JSON.stringify({ ...config, deploymentId: "newer" }), /EEXIST/)
  assert.deepEqual(JSON.parse(readFileSync(join(root, "change.json"))), change)
  console.log("Role plan kept its revision, rejected an existing role and refused to overwrite a plan")

  const web = image("web")
  mkdirSync(state(web), { mode: 0o700 })
  assert.equal((await read(web, "GET", "/")).code, 200)
  assert.equal((await read(web, "POST")).code, 404)
  assert.equal((await read(web, "GET", "/report?id=other")).code, 404)
  assert.equal((await read(web)).code, 503)
  assert.deepEqual(JSON.parse(run(web, ["first-job/worker.mjs", "check-module"])), { status: "loaded" })
  run(web, ["first-job/worker.mjs", "prepare-state"])
  run(web, ["first-job/worker.mjs", "prepare-state"], undefined, /queue file already exists/)
  for (let i = 0; i < 2; i++) run(web, ["first-job/worker.mjs", "request", "burst-1"], sample)
  assert.equal((await read(web)).code, 202)
  assert.deepEqual(summary(web), { pending: 1, completed: 0 })
  console.log("503 before setup, duplicate preparation refused, two identical requests saved one pending job")

  const next = image("redeploy")
  renameSync(state(web), state(next))
  assert.equal((await read(web)).code, 503)
  assert.equal((await read(next)).code, 202)
  run(next, [...role.command.split(" ").slice(2), "--max-jobs", "1", "--idle-timeout-ms", "2000"])
  assert.deepEqual(summary(next), { pending: 0, completed: 1 })
  assert.deepEqual(await read(next), { code: 200, body: { status: "succeeded", result: expected } })
  console.log("Moved state only. 202 pending became 200 with the expected result after one pickup")

  const changed = image("changed")
  appendFileSync(join(changed, "sample.json"), "\n")
  renameSync(state(next), state(changed))
  assert.equal((await read(changed)).code, 409)
  assert.deepEqual(summary(changed), { pending: 0, completed: 1 })
  console.log("Changed bytes returned 409. Saved queue counts unchanged")
} finally {
  rmSync(root, { recursive: true, force: true })
}
