// The waiting list form, sent in place: the page stays, and says how it went (worker/index.js). Without this script
// the form still works: the Worker answers with a page.
const MESSAGES = {
  sent: "C’est noté : on t’écrit le jour de l’ouverture, et c’est tout.",
  invalid: "Vérifie ton adresse, et coche la case pour qu’on puisse te prévenir.",
  busy: "Beaucoup d’essais d’un coup : réessaie dans une minute.",
  failed: "L’inscription n’a pas marché. Réessaie un peu plus tard."
}

document.querySelectorAll("form[data-waitlist]").forEach((form) => {
  const status = form.querySelector(".status")
  const button = form.querySelector("button")
  let sending = false
  form.addEventListener("submit", async (event) => {
    event.preventDefault()
    if (sending) return

    // aria-disabled rather than disabled: the button keeps the focus of who pressed it.
    sending = true
    button.setAttribute("aria-disabled", "true")
    status.textContent = ""
    let result = "failed"
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new URLSearchParams(new FormData(form))
      })
      result = (await response.json()).status
    } catch {
      // The network, or no Worker behind the page (a plain static preview): it failed.
    }
    status.textContent = MESSAGES[result] ?? MESSAGES.failed
    button.removeAttribute("aria-disabled")
    sending = false
    if (result === "sent") form.reset()
  })
})