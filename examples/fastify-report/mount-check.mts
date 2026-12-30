// Run once beside mount.mts, sizes.json and a freshly generated first-job/.
//   node --test mount-check.mts
// It leaves one pending job in the queue and never starts the worker.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import Fastify, { type FastifyInstance } from "fastify"
import buildReports, { type BuildReportAccess } from "./mount.mts"

const input = readFileSync(new URL("./sizes.json", import.meta.url))
const notFound = [404, { status: "not_found" }]
const pending = [202, { status: "pending" }]

// Synthetic sessions. A real app verifies its session and checks CSRF on saves.
const callers = new Map<string, { owner: string; approved: string[] }>([
  ["editor", { owner: "viewer-a", approved: ["release-42"] }],
  ["reader", { owner: "viewer-a", approved: [] }],
  ["other", { owner: "viewer-b", approved: ["release-42"] }]
])
const callerOf = (name = "") => callers.get(name)

const storeReads: string[] = []
const access: BuildReportAccess = {
  async sessionOwner(request) {
    return callerOf(request.headers.authorization)?.owner ?? null
  },
  // Deliberately careless. It ignores the owner, returns the wrong revision for
  // release-41 and uses one job key throughout, so the mount must catch mistakes.
  async readableBuild(_owner, buildId) {
    storeReads.push(buildId)
    return {
      ownerId: "viewer-a",
      buildId: buildId === "release-41" ? "release-42" : buildId,
      key: "build-1",
      input
    }
  },
  async allowSave(request, build) {
    return callerOf(request.headers.authorization)?.approved.includes(build.buildId) ?? false
  }
}

async function buildApp() {
  const app = Fastify()
  await app.register(buildReports, { prefix: "/builds", ...access })
  return app
}

async function send(app: FastifyInstance, method: "GET" | "POST", caller: string, id = "release-42") {
  const reply = await app.inject({
    method,
    url: `/builds/${id}/report`,
    headers: { authorization: caller }
  })
  return [reply.statusCode, reply.json()]
}

// Matching the body also proves the request reached the plugin, not Fastify's own 404.
async function assertDenied(app: FastifyInstance, method: "GET" | "POST") {
  for (const [caller, id] of [
    ["signed-out", "release-42"],
    ["other", "release-42"],
    ["editor", "release-41"]
  ] as const) {
    assert.deepEqual(await send(app, method, caller, id), notFound, `${method} ${caller} ${id}`)
  }

  storeReads.length = 0
  for (const id of ["Release-42", "release_42", "release%2F42", "release-42%0A", "a".repeat(65)]) {
    assert.deepEqual(await send(app, method, "editor", id), notFound, `${method} ${id}`)
  }
  assert.deepEqual(storeReads, [], "A malformed ID reached the build store")
}

async function assertSaveNeedsApproval(app: FastifyInstance) {
  assert.deepEqual(await send(app, "POST", "reader"), notFound, "The reader cannot save")
  assert.deepEqual(await send(app, "POST", "editor", "release-43"), notFound, "Approval covers one revision")
}

test("the mount scopes saves and recovers a lost reply", async () => {
  const first = await buildApp()
  await assertDenied(first, "POST")
  await assertSaveNeedsApproval(first)

  // Every denied POST pointed at the same key, so this would find a leaked save.
  const [unsaved] = await send(first, "GET", "editor")
  assert.ok(unsaved !== 200 && unsaved !== 202, "A denied POST saved a job or first-job/ was not fresh")

  // Drop the reply and the app. Only the saved queue can answer the next GET.
  await send(first, "POST", "editor")
  await first.close()

  const second = await buildApp()
  assert.deepEqual(await send(second, "GET", "editor"), pending)
  assert.deepEqual(await send(second, "GET", "reader"), pending, "Checking needs no save permission")

  // The job exists now, so a missing guard would reveal it.
  await assertDenied(second, "GET")
  await assertSaveNeedsApproval(second)
  await second.close()
})
