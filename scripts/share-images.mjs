// Draws the share images (public/partage/*.png, 1200×630): the top of each page, without the header bar. On a
// section page the hero fills the image and loses its back link.
// Usage: serve the built site (npm run preview), start Chrome with --remote-debugging-port=9333, then
// node scripts/share-images.mjs http://127.0.0.1:8787
import { writeFileSync } from "node:fs"

const base = process.argv[2]
if (!base) {
  console.error("Usage: node scripts/share-images.mjs <address of the served site>")
  process.exit(1)
}
const pages = {
  accueil: "/", agenda: "/agenda/", plantes: "/plantes/", maison: "/maison/", courses: "/courses/",
  equipements: "/equipements/", cuisine: "/cuisine/", infos: "/infos/", adresses: "/adresses/",
  confiance: "/confiance/"
}

const target = await (await fetch("http://127.0.0.1:9333/json/new?about:blank", { method: "PUT" })).json()
const socket = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve) => socket.addEventListener("open", resolve))
let lastId = 0
const pending = new Map()
socket.addEventListener("message", (message) => {
  const data = JSON.parse(message.data)
  pending.get(data.id)?.(data)
  pending.delete(data.id)
})
const send = (method, params = {}) => new Promise((resolve) => {
  lastId += 1
  pending.set(lastId, resolve)
  socket.send(JSON.stringify({ id: lastId, method, params }))
})
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false })
await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] })
await send("Page.enable")
for (const [name, path] of Object.entries(pages)) {
  await send("Page.navigate", { url: base + path })
  await wait(1500)
  const hide = `document.querySelector(".top").style.display = "none"
    const hero = document.querySelector(".sheet-hero")
    if (hero) {
      hero.style.minHeight = "630px"
      hero.querySelector(".back").style.display = "none"
    }`
  await send("Runtime.evaluate", { expression: hide })
  await wait(300)
  const shot = await send("Page.captureScreenshot", { format: "png" })
  writeFileSync(new URL(`../public/partage/${name}.png`, import.meta.url), Buffer.from(shot.result.data, "base64"))
  console.log(name)
}
await fetch(`http://127.0.0.1:9333/json/close/${target.id}`)
process.exit(0)