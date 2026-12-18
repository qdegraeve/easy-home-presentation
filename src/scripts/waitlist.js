// The waiting list form, sent in place: the page stays, and says how it went (worker/index.js). Without this script
// the form still works: the Worker answers with a page.
const MESSAGES = {
  sent: "C’est noté. Ouvre l’e-mail qu’on vient de t’envoyer et confirme ton adresse : sans ça, on ne pourra pas te " +
    "prévenir.",
  invalid: "Vérifie ton adresse, et coche la case pour qu’on puisse te prévenir.",
  busy: "Beaucoup d’essais d’un coup : réessaie dans une minute.",
  failed: "L’inscription n’a pas marché. Réessaie un peu plus tard."
}

document.querySelectorAll("form[data-waitlist]").forEach((form) => {
  const status = form.querySelector(".status")
  const button = form.querySelector("button")
  form.addEventListener("submit", async (event) => {
    event.preventDefault()
    button.disabled = true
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
    button.disabled = false
    if (result === "sent") form.reset()
  })
})