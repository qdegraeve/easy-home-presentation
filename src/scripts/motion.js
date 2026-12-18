// What moves plays only in view, and each one can be paused (WCAG 2.2.2).
document.documentElement.classList.add("js")
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => entry.target.classList.toggle("playing", entry.isIntersecting))
}, { threshold: 0 })
document.querySelectorAll(".demo").forEach((demo) => {
  observer.observe(demo)
  const button = demo.querySelector(".pause")
  button?.addEventListener("click", () => {
    button.setAttribute("aria-pressed", String(demo.classList.toggle("paused")))
  })
})
// On the wall, the drawings follow the pointer and their second pass goes the other way (vitrine.css).
const wall = document.querySelector(".wall")
if (wall && matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
  let frame = null
  let pointer = null
  const follow = () => {
    const box = wall.getBoundingClientRect()
    const x = pointer ? (pointer.x - box.left) / box.width - 0.5 : 0
    const y = pointer ? (pointer.y - box.top) / box.height - 0.5 : 0
    wall.style.setProperty("--mx", x.toFixed(3))
    wall.style.setProperty("--my", y.toFixed(3))
    frame = null
  }
  wall.addEventListener("pointermove", (event) => {
    pointer = { x: event.clientX, y: event.clientY }
    frame ||= requestAnimationFrame(follow)
  })
  wall.addEventListener("pointerleave", () => {
    pointer = null
    frame ||= requestAnimationFrame(follow)
  })
}

// An anchor of the menu stays on the page: close the menu so it does not cover where the page went.
document.querySelectorAll(".menu a").forEach((link) => {
  link.addEventListener("click", () => link.closest(".menu").removeAttribute("open"))
})