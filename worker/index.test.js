import { afterEach, beforeEach, describe, it } from "node:test"
import assert from "node:assert/strict"
import worker from "./index.js"

const WAITLIST_PATH = "/api/liste-attente"
const ORIGIN = "https://vitrine.example.com"
const brevoCalls = []
const limiterKeys = []
let brevoStatus = 201
const realFetch = globalThis.fetch
const realError = console.error

const limiter = (success = true) => ({
  limit: async ({ key }) => {
    limiterKeys.push(key)
    return { success }
  }
})

const environment = (overrides = {}) => ({
  ASSETS: { fetch: async (request) => new Response(`asset ${new URL(request.url).pathname}`) },
  WAITLIST_LIMITER: limiter(),
  WAITLIST_ADDRESS_LIMITER: limiter(),
  BREVO_API_KEY: "test-key",
  BREVO_LIST_ID: "7",
  ...overrides
})

const post = (fields, { json = true, origin = ORIGIN, ip = "192.0.2.1" } = {}) => {
  const headers = {
    "Content-Type": "application/x-www-form-urlencoded",
    Accept: json ? "application/json" : "text/html",
    "CF-Connecting-IP": ip
  }
  if (origin) headers.Origin = origin
  return new Request(`${ORIGIN}${WAITLIST_PATH}`, { method: "POST", headers, body: new URLSearchParams(fields) })
}

const consenting = { email: "Toi@Example.com", consent: "on" }
const statusOf = async (response) => (await response.json()).status

describe("the site's Worker", () => {
  beforeEach(() => {
    brevoCalls.length = 0
    limiterKeys.length = 0
    brevoStatus = 201
    globalThis.fetch = async (url, options) => {
      brevoCalls.push({ url, options })
      return new Response(null, { status: brevoStatus })
    }
    console.error = () => {}
  })

  afterEach(() => {
    globalThis.fetch = realFetch
    console.error = realError
  })

  it("serves the built pages", async () => {
    const response = await worker.fetch(new Request(`${ORIGIN}/cuisine/`), environment())
    assert.equal(await response.text(), "asset /cuisine/")
  })

  it("adds a consenting address to the Brevo list, without sending it anything", async () => {
    const response = await worker.fetch(post(consenting), environment())

    assert.equal(response.status, 200)
    assert.equal(await statusOf(response), "sent")
    assert.equal(brevoCalls.length, 1)
    assert.equal(brevoCalls[0].url, "https://api.brevo.com/v3/contacts")
    assert.equal(brevoCalls[0].options.headers["api-key"], "test-key")
    assert.deepEqual(JSON.parse(brevoCalls[0].options.body), {
      email: "toi@example.com",
      listIds: [7],
      updateEnabled: true
    })
  })

  it("refuses an address without consent, or that is not one, or a body it cannot read", async () => {
    for (const fields of [{ email: "toi@example.com" }, { email: "toi", consent: "on" }]) {
      assert.equal(await statusOf(await worker.fetch(post(fields), environment())), "invalid")
    }
    const garbled = new Request(`${ORIGIN}${WAITLIST_PATH}`, {
      method: "POST",
      headers: { "Content-Type": "multipart/form-data; boundary=x", Origin: ORIGIN, Accept: "application/json" },
      body: "not multipart"
    })
    assert.equal(await statusOf(await worker.fetch(garbled, environment())), "invalid")
    assert.equal(brevoCalls.length, 0)
  })

  it("tells a robot filling the hidden field that it worked, and sends nothing", async () => {
    const response = await worker.fetch(post({ ...consenting, leave_empty: "x" }), environment())
    assert.equal(await statusOf(response), "sent")
    assert.equal(brevoCalls.length, 0)
  })

  it("refuses a form posted from another site, or without its origin", async () => {
    for (const origin of ["https://other.example", null]) {
      assert.equal(await statusOf(await worker.fetch(post(consenting, { origin }), environment())), "failed")
    }
    assert.equal(brevoCalls.length, 0)
  })

  it("slows down too many tries from one connection, or for one address", async () => {
    for (const name of ["WAITLIST_LIMITER", "WAITLIST_ADDRESS_LIMITER"]) {
      const response = await worker.fetch(post(consenting), environment({ [name]: limiter(false) }))
      assert.equal(response.status, 429)
      assert.equal(await statusOf(response), "busy")
    }
    assert.equal(brevoCalls.length, 0)
  })

  it("counts an IPv6 connection by its /64 block, and an address by its hash", async () => {
    await worker.fetch(post(consenting, { ip: "2001:db8:1:2::abcd" }), environment())
    assert.equal(limiterKeys[0], "2001:db8:1:2::/64")
    assert.match(limiterKeys[1], /^[0-9a-f]{64}$/)
    assert.ok(!limiterKeys.some((key) => key.includes("example")))
  })

  it("fails without its Brevo settings, and when Brevo refuses or fails", async () => {
    for (const overrides of [{ BREVO_API_KEY: "" }, { BREVO_LIST_ID: "" }, { BREVO_LIST_ID: "abc" }]) {
      assert.equal(await statusOf(await worker.fetch(post(consenting), environment(overrides))), "failed")
    }
    assert.equal(brevoCalls.length, 0)

    for (const status of [400, 401, 500]) {
      brevoStatus = status
      assert.equal(await statusOf(await worker.fetch(post(consenting), environment())), "failed")
    }
  })

  it("answers a form sent without JavaScript with a page", async () => {
    const sent = await worker.fetch(post(consenting, { json: false }), environment())
    assert.equal(sent.status, 303)
    assert.equal(sent.headers.get("Location"), `${ORIGIN}/liste-attente/envoyee/`)

    const refused = await worker.fetch(post({ email: "toi" }, { json: false }), environment())
    assert.equal(refused.headers.get("Location"), `${ORIGIN}/liste-attente/erreur/`)
  })

  it("only takes a POST", async () => {
    const response = await worker.fetch(new Request(`${ORIGIN}${WAITLIST_PATH}`), environment())
    assert.equal(response.status, 405)
  })
})