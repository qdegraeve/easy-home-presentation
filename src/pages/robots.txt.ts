import type { APIRoute } from "astro"

// Everything may be crawled: until the launch, the pages themselves say noindex (Base.astro). The sitemap needs the
// site's address (astro.config.mjs).
export const GET: APIRoute = ({ site }) => {
  const lines = ["User-agent: *", "Allow: /"]
  if (site) lines.push(`Sitemap: ${new URL("/sitemap.xml", site).href}`)

  return new Response(`${lines.join("\n")}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}