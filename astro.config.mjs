import { defineConfig } from "astro/config"

// Plain static HTML: no adapter, Cloudflare serves the built files as Workers static assets (wrangler.jsonc).
// HTML whitespace is kept as written: compressing it glues words split across lines between inline tags.
export default defineConfig({
  // The address of the site, for the canonical links, the share images and the sitemap: set SITE_URL in the build
  // settings at the launch. Without it, the pages have no canonical link and the sitemap is empty.
  site: process.env.SITE_URL || undefined,
  compressHTML: false,
  build: { inlineStylesheets: "never" },
  devToolbar: { enabled: false },
  // Lightning CSS folds `animation-timeline` into the `animation` shorthand, which browsers reject: the box scene
  // and the wall drift lose their animation. esbuild keeps the longhands.
  vite: { build: { cssMinify: "esbuild" } }
})