// The site's Worker (wrangler.jsonc): it serves the built pages, and takes the waiting list form. The address joins a
// Brevo contact list, and nothing is sent to it before the opening: no confirmation e-mail, so the form cannot be
// used to send mail to someone else nor to use up the Brevo quota the app shares (ADR 0034). Nothing is stored here,
// and only Brevo's status code is logged, never the address.

// A Worker module exports its handlers only: the tests repeat this path.
const WAITLIST_PATH = "/api/liste-attente"
const BREVO_CONTACTS = "https://api.brevo.com/v3/contacts"
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_BODY_BYTES = 4096

// Without JavaScript the form gets a page back; with it, a status the page shows in place (waitlist.js).
const PAGES = {
  sent: "/liste-attente/envoyee/",
  invalid: "/liste-attente/erreur/",
  busy: "/liste-attente/erreur/",
  failed: "/liste-attente/erreur/"
}
const HTTP_STATUSES = { sent: 200, invalid: 400, busy: 429, failed: 400 }

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname !== WAITLIST_PATH) return env.ASSETS.fetch(request)
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } })

    const status = await join(request, env, url)
    if (request.headers.get("Accept")?.includes("application/json")) {
      return Response.json({ status }, { status: HTTP_STATUSES[status] })
    }
    return Response.redirect(new URL(PAGES[status], url.origin), 303)
  }
}

async function join(request, env, url) {
  // Only this site's pages post here (browsers send Origin with a form's POST).
  if (request.headers.get("Origin") !== url.origin) return "failed"
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BODY_BYTES) return "invalid"

  let form
  try {
    form = await request.formData()
  } catch {
    return "invalid"
  }
  // A field people never see: a robot that fills it in is told it worked, and nothing is sent.
  if (form.get("leave_empty")) return "sent"

  const email = String(form.get("email") ?? "").trim().toLowerCase()
  if (!EMAIL.test(email) || email.length > 254 || form.get("consent") !== "on") return "invalid"

  try {
    const byConnection = await env.WAITLIST_LIMITER.limit({ key: connectionKey(request) })
    const byAddress = await env.WAITLIST_ADDRESS_LIMITER.limit({ key: await sha256(email) })
    if (!byConnection.success || !byAddress.success) return "busy"
  } catch (error) {
    console.error("waitlist: rate limiter unavailable", error.name)
    return "failed"
  }

  const listId = Number(env.BREVO_LIST_ID)
  if (!env.BREVO_API_KEY || !Number.isInteger(listId) || listId <= 0) {
    console.error("waitlist: Brevo is not configured")
    return "failed"
  }

  try {
    // updateEnabled: an address already on the list is answered like a new one, so the form tells nobody who is.
    const response = await fetch(BREVO_CONTACTS, {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email, listIds: [listId], updateEnabled: true })
    })
    if (response.ok) return "sent"
    console.error("waitlist: Brevo answered", response.status)
    return "failed"
  } catch (error) {
    console.error("waitlist: Brevo unreachable", error.name)
    return "failed"
  }
}

// The tries are counted per connection: an IPv4 address, or the /64 block of an IPv6 one (what a home gets).
function connectionKey(request) {
  const address = request.headers.get("CF-Connecting-IP") ?? "unknown"
  if (!address.includes(":")) return address
  const [head, tail = ""] = address.split("::")
  const headGroups = head ? head.split(":") : []
  const tailGroups = tail ? tail.split(":") : []
  const missing = Array(Math.max(0, 8 - headGroups.length - tailGroups.length)).fill("0")
  return [...headGroups, ...missing, ...tailGroups].slice(0, 4).join(":") + "::/64"
}

async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}