import { afterEach, beforeEach, describe, it } from "node:test"
import assert from "node:assert/strict"
import worker from "./index.js"

const WAITLIST_PATH = "/api/liste-attente"

const ORIGIN = "https://vitrine.example.com"
const brevoCalls = []
let brevoStatus = 201
const realFetch = globalThis.fetch

const environment = (overrides = {}) => ({
  ASSETS: { fetch: async (request) => new Response(`asset ${new URL(request.url).pathname}`) },
  WAITLIST_LIMITER: { limit: async () => ({ success: true }) },
  BREVO_API_KEY: "test-key",
  BREVO_LIST_ID: "7",
  BREVO_DOI_TEMPLATE_ID: "3",
  ...overrides
})

const post = (fields, { json = true, origin = ORIGIN } = {}) => new Request(`${ORIGIN}${WAITLIST_PATH}`, {
  method: "POST",
  headers: {
    "Content-Type": "application/x-www-form-urlencoded",
    Origin: origin,
    Accept: json ? "application/json" : "text/html",
    "CF-Connecting-IP": "192.0.2.1"
  },
  body: new URLSearchParams(fields)
})

const statusOf = async (response) => (await response.json()).status

describe("the site's Worker", () => {
  beforeEach(() => {
    brevoCalls.length = 0
    brevoStatus = 201
    globalThis.fetch = async (url, options) => {
      brevoCalls.push({ url, options })
      return new Response(null, { status: brevoStatus })
    }
  })

  afterEach(() => {
    globalThis.fetch = realFetch
  })

  it("serves the built pages", async () => {
    const response = await worker.fetch(new Request(`${ORIGIN}/cuisine/`), environment())
    assert.equal(await response.text(), "asset /cuisine/")
  })

  it("sends a consenting address to Brevo's double opt-in", async () => {
    const response = await worker.fetch(post({ email: "toi@example.com", consent: "on" }), environment())

    assert.equal(response.status, 200)
    assert.equal(await statusOf(response), "sent")
    assert.equal(brevoCalls.length, 1)
    assert.equal(brevoCalls[0].url, "https://api.brevo.com/v3/contacts/doubleOptinConfirmation")
    assert.equal(brevoCalls[0].options.headers["api-key"], "test-key")
    assert.deepEqual(JSON.parse(brevoCalls[0].options.body), {
      email: "toi@example.com",
      includeListIds: [7],
      templateId: 3,
      redirectionUrl: `${ORIGIN}/liste-attente/confirmee/`
    })
  })

  it("refuses an address without consent, or that is not one", async () => {
    for (const fields of [{ email: "toi@example.com" }, { email: "toi", consent: "on" }]) {
      const response = await worker.fetch(post(fields), environment())
      assert.equal(await statusOf(response), "invalid")
    }
    assert.equal(brevoCalls.length, 0)
  })

  it("tells a robot filling the hidden field that it worked, and sends nothing", async () => {
    const response = await worker.fetch(
      post({ email: "toi@example.com", consent: "on", website: "https://spam.example" }),
      environment()
    )
    assert.equal(await statusOf(response), "sent")
    assert.equal(brevoCalls.length, 0)
  })

  it("refuses a form posted from another site", async () => {
    const request = post({ email: "toi@example.com", consent: "on" }, { origin: "https://other.example" })
    assert.equal(await statusOf(await worker.fetch(request, environment())), "failed")
    assert.equal(brevoCalls.length, 0)
  })

  it("slows down too many tries", async () => {
    const limited = environment({ WAITLIST_LIMITER: { limit: async () => ({ success: false }) } })
    assert.equal(await statusOf(await worker.fetch(post({ email: "toi@example.com", consent: "on" }), limited)), "busy")
    assert.equal(brevoCalls.length, 0)
  })

  it("fails without its Brevo settings, and when Brevo fails", async () => {
    const unset = environment({ BREVO_API_KEY: "" })
    assert.equal(await statusOf(await worker.fetch(post({ email: "toi@example.com", consent: "on" }), unset)), "failed")

    brevoStatus = 500
    const response = await worker.fetch(post({ email: "toi@example.com", consent: "on" }), environment())
    assert.equal(await statusOf(response), "failed")
  })

  it("answers a form sent without JavaScript with a page", async () => {
    const request = post({ email: "toi@example.com", consent: "on" }, { json: false })
    const response = await worker.fetch(request, environment())
    assert.equal(response.status, 303)
    assert.equal(response.headers.get("Location"), `${ORIGIN}/liste-attente/envoyee/`)
  })

  it("only takes a POST", async () => {
    const response = await worker.fetch(new Request(`${ORIGIN}${WAITLIST_PATH}`), environment())
    assert.equal(response.status, 405)
  })
})