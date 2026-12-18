// The site's Worker (wrangler.jsonc): it serves the built pages, and takes the waiting list form. The address goes to
// a Brevo contact list through Brevo's double opt-in: Brevo sends the confirmation e-mail, and the contact joins the
// list only once confirmed (ADR 0034). Nothing is stored here, and the address is never logged.

// A Worker module exports its handlers only: the tests repeat this path.
const WAITLIST_PATH = "/api/liste-attente"
const BREVO_DOUBLE_OPT_IN = "https://api.brevo.com/v3/contacts/doubleOptinConfirmation"
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Without JavaScript the form gets a page back; with it, a status the page shows in place (waitlist.js).
const PAGES = {
  sent: "/liste-attente/envoyee/",
  invalid: "/liste-attente/erreur/",
  busy: "/liste-attente/erreur/",
  failed: "/liste-attente/erreur/"
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname !== WAITLIST_PATH) return env.ASSETS.fetch(request)
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } })

    const status = await join(request, env, url)
    if (request.headers.get("Accept")?.includes("application/json")) {
      return Response.json({ status }, { status: status === "sent" ? 200 : 400 })
    }
    return Response.redirect(new URL(PAGES[status], url.origin), 303)
  }
}

async function join(request, env, url) {
  // Only this site's pages post here.
  if (request.headers.get("Origin") !== url.origin) return "failed"

  let form
  try {
    form = await request.formData()
  } catch {
    return "invalid"
  }
  // A field people never see: a robot that fills it in is told it worked, and nothing is sent.
  if (form.get("website")) return "sent"

  const email = String(form.get("email") ?? "").trim()
  if (!EMAIL.test(email) || email.length > 254 || form.get("consent") !== "on") return "invalid"

  const { success } = await env.WAITLIST_LIMITER.limit({ key: request.headers.get("CF-Connecting-IP") ?? "unknown" })
  if (!success) return "busy"

  if (!env.BREVO_API_KEY || !env.BREVO_LIST_ID || !env.BREVO_DOI_TEMPLATE_ID) return "failed"

  try {
    const response = await fetch(BREVO_DOUBLE_OPT_IN, {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        email,
        includeListIds: [Number(env.BREVO_LIST_ID)],
        templateId: Number(env.BREVO_DOI_TEMPLATE_ID),
        redirectionUrl: new URL("/liste-attente/confirmee/", url.origin).href
      })
    })
    if (response.ok) return "sent"
    // Brevo refuses an address it deems invalid with a 400; anything else is on our side or theirs.
    return response.status === 400 ? "invalid" : "failed"
  } catch {
    return "failed"
  }
}