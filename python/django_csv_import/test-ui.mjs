import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"

import { checkUpload, prepareUpload } from "./static/django_csv_import/upload-client.mjs"

const ID = "daily-1"
const TOKEN = "a".repeat(64)
const DIGEST = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
const OTHER = "0".repeat(64)
const FETCH_OPTIONS = {
  mode: "same-origin", credentials: "same-origin", redirect: "error", cache: "no-store",
}
const PENDING = { state: "pending", digest: DIGEST, rows: 0, summary: null }
const READY = { state: "ready", digest: DIGEST, rows: 2, summary: { march: 2, april: null } }

const csv = () => new Blob(["abc"])
const mockFetch = (t, reply) => t.mock.method(globalThis, "fetch", async () => reply())
const json = (data, status = 200) => () => Response.json(data, { status })

test("prepare reads and hashes exact bytes once without sending", async t => {
  const fetch = mockFetch(t, json({}))
  const bytes = new Uint8Array([0xff, 0, 13, 10])
  const file = new File([bytes], "sample.csv")
  const read = t.mock.method(file, "arrayBuffer")
  const upload = await prepareUpload(file, ID)

  assert.equal(upload.requestId, ID)
  assert.equal(upload.bytes, 4)
  assert.equal(upload.digest, createHash("sha256").update(bytes).digest("hex"))
  assert.ok(Object.isFrozen(upload))
  assert.equal((await prepareUpload(csv(), ID)).digest, DIGEST)
  assert.equal(read.mock.callCount(), 1)
  assert.equal(fetch.mock.callCount(), 0)
})

test("prepare enforces the size limit before reading", async t => {
  const large = new Blob([new Uint8Array(65_537)])
  const read = t.mock.method(large, "arrayBuffer")
  await assert.rejects(prepareUpload(large, ID), /65,536 bytes/)
  assert.equal(read.mock.callCount(), 0)
  await assert.rejects(prepareUpload(new Blob([]), ID), /65,536 bytes/)
  await assert.rejects(prepareUpload("abc", ID), /Choose a CSV file/)
  assert.equal((await prepareUpload(new Blob([new Uint8Array(65_536)]), ID)).bytes, 65_536)
})

test("prepare explains unreadable and changed files", async t => {
  const unreadable = csv()
  t.mock.method(unreadable, "arrayBuffer", async () => { throw new Error("gone") })
  await assert.rejects(prepareUpload(unreadable, ID), /could not be read/)
  const changed = csv()
  t.mock.method(changed, "arrayBuffer", async () => new ArrayBuffer(2))
  await assert.rejects(prepareUpload(changed, ID), /changed while it was read/)
})

test("prepare requires Web Crypto", async t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "crypto")
  t.after(() => Object.defineProperty(globalThis, "crypto", original))
  Object.defineProperty(globalThis, "crypto", { value: undefined, configurable: true })
  await assert.rejects(prepareUpload(csv(), ID), /HTTPS or localhost/)
})

test("invalid IDs and digests never reach the network", async t => {
  const fetch = mockFetch(t, json(PENDING))
  for (const id of [undefined, 1, [ID], "", "-a", "_a", "a/b", "../a", "a.b", "a?b", "a\n", "é", "a".repeat(65)]) {
    await assert.rejects(prepareUpload(csv(), id), /request ID/)
    await assert.rejects(checkUpload(id, DIGEST), /request ID/)
  }
  for (const digest of [undefined, [DIGEST], "", DIGEST.toUpperCase(), DIGEST.slice(1), `${DIGEST}\n`]) {
    await assert.rejects(checkUpload(ID, digest), /original SHA-256 digest/)
  }
  assert.equal(fetch.mock.callCount(), 0)
  await prepareUpload(csv(), "a".repeat(64))
})

test("submit posts the bound bytes and returns only state and digest", async t => {
  const fetch = mockFetch(t, json({ state: "pending", digest: DIGEST, private: "no" }, 202))
  const receipt = await (await prepareUpload(csv(), ID)).submit(TOKEN)

  assert.deepEqual(receipt, { state: "pending", digest: DIGEST })
  assert.ok(Object.isFrozen(receipt))
  assert.equal(fetch.mock.callCount(), 1)
  const [url, { body, ...options }] = fetch.mock.calls[0].arguments
  assert.equal(url, "/imports/daily-1")
  assert.equal(new TextDecoder().decode(body), "abc")
  assert.deepEqual(options, {
    ...FETCH_OPTIONS, method: "POST",
    headers: { "Content-Type": "text/csv", "X-CSRFToken": TOKEN },
  })
})

test("submit accepts finished states for an identical earlier upload", async t => {
  for (const state of ["ready", "rejected"]) {
    mockFetch(t, json({ state, digest: DIGEST }))
    assert.equal((await (await prepareUpload(csv(), ID)).submit(TOKEN)).state, state)
    t.mock.restoreAll()
  }
})

test("a bad CSRF token does not use up the submission", async t => {
  const fetch = mockFetch(t, json({ state: "pending", digest: DIGEST }, 202))
  const upload = await prepareUpload(csv(), ID)
  for (const token of [undefined, "", "a".repeat(33), `${TOKEN}\n`]) {
    await assert.rejects(upload.submit(token), /Nothing was sent/)
  }
  assert.equal(fetch.mock.callCount(), 0)
  await upload.submit(TOKEN)
  assert.equal(fetch.mock.callCount(), 1)
})

test("concurrent submits send once", async t => {
  const fetch = mockFetch(t, json({ state: "pending", digest: DIGEST }, 202))
  const upload = await prepareUpload(csv(), ID)
  const [first, second] = await Promise.allSettled([upload.submit(TOKEN), upload.submit(TOKEN)])
  assert.equal(first.status, "fulfilled")
  assert.match(second.reason.message, /already submitted/)
  assert.equal(fetch.mock.callCount(), 1)
})

test("a lost reply is uncertain and cannot be resubmitted", async t => {
  const cause = new TypeError("connection lost")
  const fetch = mockFetch(t, () => { throw cause })
  const upload = await prepareUpload(csv(), ID)
  await assert.rejects(upload.submit(TOKEN), error => {
    assert.match(error.message, /may have been saved/)
    assert.equal(error.cause, cause)
    return true
  })
  await assert.rejects(upload.submit(TOKEN), /already submitted/)
  assert.equal(fetch.mock.callCount(), 1)
})

test("submit stops on refusals and unexpected replies", async t => {
  const cases = [
    [json({}, 400), /empty or incomplete/],
    [() => new Response("<html>", { status: 403 }), /CSRF check/],
    [json({}, 404), /active account/],
    [json({ error: "Check the original upload." }, 409), /different file/],
    [json({}, 413), /too large/],
    [json({}, 415), /text\/csv/],
    [json({}, 500), /unexpected status 500.*may have been saved/],
    [json({ state: "pending", digest: DIGEST }, 201), /unexpected status 201/],
    [() => new Response("<html>"), /not readable JSON.*may have been saved/],
    [json(null, 202), /no valid digest/],
    [json({ state: "pending", digest: OTHER }, 202), /different file/],
    [json({ state: "ready", digest: DIGEST }, 202), /unexpected state/],
    [json({ state: "pending", digest: DIGEST }, 200), /unexpected state/],
  ]
  for (const [reply, message] of cases) {
    const fetch = mockFetch(t, reply)
    await assert.rejects((await prepareUpload(csv(), ID)).submit(TOKEN), message)
    assert.equal(fetch.mock.callCount(), 1)
    t.mock.restoreAll()
  }
})

test("check makes one GET and returns only receipt fields", async t => {
  for (const saved of [PENDING, READY, { ...PENDING, state: "rejected" }]) {
    const fetch = mockFetch(t, json({ ...saved, private: "no" }))
    const receipt = await checkUpload(ID, DIGEST)
    assert.deepEqual(receipt, saved)
    assert.ok(Object.isFrozen(receipt))
    assert.ok(Object.isFrozen(receipt.summary))
    assert.equal(fetch.mock.callCount(), 1)
    assert.deepEqual(fetch.mock.calls[0].arguments, [
      "/imports/daily-1", { ...FETCH_OPTIONS, method: "GET" },
    ])
    t.mock.restoreAll()
  }
})

test("check stops on missing, mismatched and malformed receipts", async t => {
  const cases = [
    [() => { throw new TypeError("offline") }, /No usable reply.*state is unknown/],
    [json({}, 404), /still be in flight/],
    [json(PENDING, 202), /unexpected status 202/],
    [json({}, 503), /unexpected status 503/],
    [() => new Response("<html>"), /not readable JSON/],
    [json({}), /no valid digest/],
    [json({ ...READY, digest: OTHER }), /different file/],
    [json({ ...PENDING, state: "writing" }), /unexpected state/],
    [json({ ...PENDING, rows: 1 }), /unexpected results/],
    [json({ ...READY, rows: 0 }), /unexpected results/],
    [json({ ...READY, rows: 501 }), /unexpected results/],
    [json({ ...READY, rows: 250, summary: { march: 101 } }), /unexpected results/],
    [json({ ...READY, rows: "2" }), /unexpected results/],
    [json({ ...READY, summary: null }), /unexpected results/],
    [json({ ...READY, summary: [2] }), /unexpected results/],
    [json({ ...READY, summary: {} }), /unexpected results/],
    [json({ ...READY, summary: { "bad reference": 1 } }), /unexpected results/],
    [json({ ...READY, summary: { march: 0 } }), /unexpected results/],
    [json({ ...READY, summary: { march: 3 } }), /unexpected results/],
  ]
  for (const [reply, message] of cases) {
    const fetch = mockFetch(t, reply)
    await assert.rejects(checkUpload(ID, DIGEST), message)
    assert.equal(fetch.mock.callCount(), 1)
    t.mock.restoreAll()
  }
})
