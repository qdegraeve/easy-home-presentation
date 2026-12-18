import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { sections } from "../data/sections"

// The pages to index, for search engines. Absolute addresses need the site's (astro.config.mjs): until it is set,
// the sitemap is empty.
export const GET: APIRoute = async ({ site }) => {
  const articles = await getCollection("conseils")
  const paths = [
    "/",
    ...sections.flatMap((section) => (section.page ? [section.page] : [])),
    "/conseils/",
    ...articles.map((article) => `/conseils/${article.id}/`)
  ]
  const urls = site ? paths.map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`) : []
  const body = [
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
    "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">",
    ...urls,
    "</urlset>"
  ].join("\n")

  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } })
}