import { test } from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"

// A screen moves with the classes in-N, out-N, press-N and tick-N (vitrine.css): each sets the `animation` of its
// element, so two of them on the same element override each other and one never plays. Nest them instead.
test("no element of the pages carries two screen animations", () => {
  const pages = readdirSync(new URL("../src/pages/", import.meta.url), { recursive: true })
    .filter((name) => name.endsWith(".astro"))
  const offenders = pages.flatMap((name) => {
    const source = readFileSync(new URL(`../src/pages/${name}`, import.meta.url), "utf8")
    return [...source.matchAll(/class="([^"]*)"/g)]
      .map((match) => match[1])
      .filter((classes) => classes.split(/\s+/).filter((name) => /^(in|out|press|tick)-\d+$/.test(name)).length > 1)
      .map((classes) => `${name}: ${classes}`)
  })

  assert.deepEqual(offenders, [])
})