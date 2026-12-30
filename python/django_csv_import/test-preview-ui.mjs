import assert from "node:assert/strict"
import { test } from "node:test"
import { checkPreview, preparePreview } from "./static/django_csv_import/preview-client.mjs"

const id = "daily-1"
const token = "c".repeat(64)
const digest = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
const pending = { state: "pending", rows: 0, summary: null, digest, review: null }
const previewed = {
  state: "previewed", rows: 5, digest, summary: { march: 2, april: 2 }, review: "a".repeat(64),
}
const ready = { ...previewed, state: "ready" }
const read = () => checkPreview(id, digest)
const mock = (t, fn) => t.mock.method(globalThis, "fetch", fn)

test("prepare offline, lose the preview POST reply, then read only", async t => {
  const calls = mock(t, async (url, init) => {
    assert.equal(url, "/imports/daily-1/preview")
    if (init.method === "POST") throw new Error("lost")
    return Response.json(pending)
  })
  const prepared = await preparePreview(new Blob(["abc"]), id)
  assert.equal(calls.mock.callCount(), 0)
  assert.equal(prepared.digest, digest)
  await assert.rejects(prepared.submit(token), /lost/)
  await assert.rejects(prepared.submit(token))
  assert.deepEqual(await read(), pending)
  const [send, get] = calls.mock.calls.map(call => call.arguments[1])
  assert.equal(calls.mock.callCount(), 2)
  assert.equal(new TextDecoder().decode(send.body), "abc")
  assert.deepEqual(send.headers, { "Content-Type": "text/csv", "X-CSRFToken": token })
  assert.deepEqual(get, {
    method: "GET", credentials: "same-origin", mode: "same-origin", redirect: "error", cache: "no-store",
  })
})

test("even a repeated preview POST cannot offer confirmation", async t => {
  mock(t, async () => Response.json(previewed))
  const file = await preparePreview(new Blob(["abc"]), id)
  assert.deepEqual(await file.submit(token), { state: "previewed", digest })
})

test("one explicit confirmation carries only the reviewed token for this ID", async t => {
  const calls = mock(t, async (_url, init) => Response.json(init.method === "GET" ? previewed : ready))
  const saved = await read()
  assert.equal(calls.mock.callCount(), 1)
  assert.equal(Object.isFrozen(saved.summary), true)
  const reply = saved.confirm(token)
  await assert.rejects(saved.confirm(token))
  assert.deepEqual(await reply, ready)
  assert.equal(calls.mock.callCount(), 2)
  assert.deepEqual(calls.mock.calls[1].arguments, ["/imports/daily-1/confirm", {
    method: "POST", body: previewed.review, headers: { "Content-Type": "text/plain", "X-CSRFToken": token },
    credentials: "same-origin", mode: "same-origin", redirect: "error", cache: "no-store",
  }])
})

test("lost confirmation is checked with a GET and a ready receipt offers no import", async t => {
  let receipt = previewed
  const calls = mock(t, async (_url, init) => {
    if (init.method === "POST") {
      receipt = ready
      throw new Error("lost")
    }
    return Response.json(receipt)
  })
  const saved = await read()
  await assert.rejects(saved.confirm(token), /lost/)
  await assert.rejects(saved.confirm(token))
  assert.deepEqual(await read(), ready)
  assert.deepEqual(calls.mock.calls.map(call => call.arguments[1].method), ["GET", "POST", "GET"])
})

test("wrong account, file or incomplete review cannot produce a confirmation", async t => {
  let response
  const calls = mock(t, async () => response)
  for (response of [
    new Response(null, { status: 404 }),
    Response.json({ ...previewed, digest: "b".repeat(64) }),
    Response.json({ ...previewed, review: null }),
    Response.json({ ...previewed, rows: 1 }),
    Response.json({ ...pending, review: previewed.review }),
  ]) await assert.rejects(read())
  response = Response.json({ ...pending, state: "rejected" })
  assert.equal((await read()).confirm, undefined)
  assert.ok(calls.mock.calls.every(call => call.arguments[1].method === "GET"))
})

test("a different review or summary does not count as a successful confirmation", async t => {
  let response
  mock(t, async (_url, init) => Response.json(init.method === "GET" ? previewed : response))
  for (response of [
    { ...ready, review: "f".repeat(64) },
    { ...ready, summary: { march: 1, april: 2 } },
  ]) await assert.rejects((await read()).confirm(token))
})
