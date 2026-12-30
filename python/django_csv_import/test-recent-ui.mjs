// Exercise both page modules with real file hashing and only a simulated HTTP boundary.
import assert from "node:assert/strict"
import { test } from "node:test"

const hash = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
const csv = () => new Blob(["abc"])
const pending = { state: "pending", digest: hash, rows: 0, summary: null, review: null }

async function page(t, preview) {
  const controls = new Map()
  function el(id) {
    if (!controls.has(id)) controls.set(id, {
      value: "", files: [], checked: false,
      addEventListener(type, fn) { this["on" + type] = fn },
      focus() {}, select() {}, replaceChildren() {}, append() {},
    })
    return controls.get(id)
  }
  let choice
  const recent = el("recent")
  recent.querySelector = () => choice?.checked ? choice : null
  const file = el("original-csv")
  globalThis.document = {
    getElementById: el, createElement: () => ({}),
    querySelector: () => ({ value: "a".repeat(64) }),
  }
  globalThis.location = { pathname: preview ? "/imports/preview/" : "/imports/" }
  t.after(() => { delete globalThis.document; delete globalThis.location })
  let reply = pending
  const requests = t.mock.method(globalThis, "fetch", async () => Response.json(reply))
  const module = preview ? "preview" : "form"
  await import(`./static/django_csv_import/${module}.mjs?${encodeURIComponent(t.name)}`)
  return {
    el, requests,
    respond(data) { reply = data },
    choose(id) {
      choice = { value: id, checked: true }
      return recent.onchange({ target: choice })
    },
    read(blob) {
      file.files = [blob]
      return recent.onchange({ target: file })
    },
    pair: () => preview ? el("receipt").value : el("request-id").value + "\n" + el("digest").value,
  }
}

for (const preview of [false, true]) {
  const mode = preview ? "preview" : "direct"
  test(mode + ": recover locally, then check once with no new submission", async t => {
    const { el, requests, choose, read, pair, respond } = await page(t, preview)
    el("csv").files = [csv()]
    el("csv").onchange()
    await el("prepare").onclick()
    el("saved").checked = true
    el("saved").onchange()
    assert.equal(el(preview ? "send" : "submit").disabled, false)

    await choose("daily-1")
    assert.equal(el("pair").value, "")
    assert.equal(el(preview ? "send" : "submit").disabled, true)
    await read(csv())
    assert.equal(pair(), "daily-1\n" + hash)
    assert.equal(el("check").disabled, false)
    assert.equal(requests.mock.callCount(), 0)
    if (preview) respond({ state: "previewed", digest: hash, rows: 2, summary: { march: 2 }, review: "b".repeat(64) })
    await el("check").onclick()
    assert.deepEqual(requests.mock.calls.map(call => call.arguments), [
      [preview ? "/imports/daily-1/preview" : "/imports/daily-1",
        { method: "GET", credentials: "same-origin", mode: "same-origin", redirect: "error", cache: "no-store" }],
    ])
    if (preview) {
      assert.equal(el("decision").hidden, false)
      el("approved").checked = true
      el("approved").onchange()
    } else assert.equal(el("pickup").hidden, false)

    await choose("daily-2")
    assert.equal(el("pickup").hidden, true)
    if (preview) {
      assert.equal(el("decision").hidden, true)
      assert.equal(el("approved").checked, false)
      el("confirm").onclick()
    }
    await read(new Blob(["different"]))
    await el("check").onclick()
    assert.equal(requests.mock.callCount(), 2)
    assert.equal(requests.mock.calls[1].arguments[1].method, "GET")
    assert.equal(el(preview ? "fresh" : "new-upload").disabled, true)
    assert.equal(el(preview ? "details" : "summary").hidden, true)
    assert.match(el(preview ? "status" : "result").textContent, /SHA-256/)
    if (preview) assert.equal(el("decision").hidden, true)
  })

  test(mode + ": stale file reads cannot replace another selection or a pasted receipt", async t => {
    const { el, choose, read, requests, pair } = await page(t, preview)
    const delayed = csv()
    const first = Promise.withResolvers()
    t.mock.method(delayed, "arrayBuffer", () => first.promise)
    await choose("older")
    const slow = read(delayed)
    await choose("later")
    await read(new Blob([]))
    first.resolve(await csv().arrayBuffer())
    await slow
    assert.equal(pair(), "later\n")
    assert.equal(el("check").disabled, true)
    assert.match(el("local-status").textContent, /Nothing sent/)

    const another = read(csv())
    const saved = "manual\n" + hash
    if (preview) {
      el("receipt").value = saved
      el("receipt").oninput()
    } else {
      el("request-id").onpaste({ clipboardData: { getData: () => saved }, preventDefault() {} })
    }
    await another
    assert.equal(pair(), saved)
    assert.equal(requests.mock.callCount(), 0)
    await el("check").onclick()
    assert.equal(requests.mock.calls[0].arguments[0], preview ? "/imports/manual/preview" : "/imports/manual")
    assert.equal(el("pickup").hidden, false)
  })
}
