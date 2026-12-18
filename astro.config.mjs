import { defineConfig } from "astro/config"

// Plain static HTML: no adapter, Cloudflare serves the built files as Workers static assets (wrangler.jsonc).
// HTML whitespace is kept as written: compressing it glues words split across lines between inline tags.
export default defineConfig({
  compressHTML: false,
  build: { inlineStylesheets: "never" },
  devToolbar: { enabled: false },
  // Lightning CSS folds `animation-timeline` into the `animation` shorthand, which browsers reject: the box scene
  // and the wall drift lose their animation. esbuild keeps the longhands.
  vite: { build: { cssMinify: "esbuild" } }
})