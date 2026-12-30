// Reuse each page's local file checks. Keep only the digest, never a submit callback.
export function bindRecent(prepare, fill) {
  const group = document.getElementById("recent")
  if (!group) return () => {}
  const original = document.getElementById("original-csv")
  const message = document.getElementById("local-status")
  const selected = () => group.querySelector("input:checked")
  let generation = 0

  group.onchange = async event => {
    const choice = selected()
    if (group.disabled || !choice) return
    const current = ++generation
    const id = choice.value
    fill(id, "")
    message.textContent = ""
    if (event.target !== original) {
      original.value = ""
      original.disabled = false
      return
    }
    const file = original.files[0]
    if (!file) return
    message.textContent = "Calculating SHA-256 on this device…"
    try {
      const { digest } = await prepare(file, id)
      if (current !== generation) return
      original.value = ""
      fill(id, digest)
      message.textContent = "Both lines filled in. Nothing sent. Choose Check receipt."
      document.getElementById("check").focus()
    } catch {
      if (current !== generation) return
      original.value = ""
      message.textContent = "Nothing sent. Choose the original CSV (1–65,536 bytes) over HTTPS or localhost."
    }
  }

  // Editing the pair or starting an operation supersedes even a read still in flight.
  return function reset(disabled = false) {
    generation++
    group.disabled = disabled
    const choice = selected()
    if (choice) choice.checked = false
    original.value = ""
    original.disabled = true
    message.textContent = ""
  }
}
