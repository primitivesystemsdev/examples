import { isAxiosError } from "axios"
import { useLayoutEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"

import { ReportsService } from "@/client"

const path = { key: "march" }
const body = { invoices: [50, 75], payment: 125 }
const revision =
  "c30f883cd0d825adebbfa73f635be3e89ac3d5fa3bfb42c727e70d6f8bd30407"
const inputSha256 =
  "db9a9e44052b8ed579e7166d357fa98fde984fea07fc7d48c1010d4ba6d49879"

type Props = { ownerId: string }
type Phase = "start" | "busy" | "check" | { attemptKey: string }

export default function MarchReport({ ownerId }: Props) {
  const [sessionChanged, setSessionChanged] = useState(false)
  useLayoutEffect(() => {
    function onStorage({ key }: StorageEvent) {
      if (key !== "access_token" && key !== null) return
      // The template may still have the previous user cached.
      flushSync(() => setSessionChanged(true))
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  if (!ownerId?.trim()) return null
  if (sessionChanged) {
    return (
      <p role="status">
        Sign-in changed. Reload and check the receipt under the original account.
        A submission may have saved.
      </p>
    )
  }
  return <Trial key={ownerId} ownerId={ownerId} />
}

// The tab remembers only a flag per account for this demo. The server
// still decides which requests this user can read and submit.
async function availableKey(ownerId: string) {
  try {
    const bytes = new TextEncoder().encode(`sqlite:march:${ownerId}`)
    const digest = await crypto.subtle.digest("SHA-256", bytes)
    const tag = btoa(String.fromCharCode(...new Uint8Array(digest)))
    const key = `primitive:march:${tag}`
    return window.sessionStorage.getItem(key) === null ? key : null
  } catch {
    return null
  }
}

function Trial({ ownerId }: Props) {
  const [phase, setPhase] = useState<Phase>("start")
  const [message, setMessage] = useState("Check for a saved report first.")

  const active = useRef<AbortController | null>(null)
  useLayoutEffect(() => {
    return () => {
      active.current?.abort()
      active.current = null
    }
  }, [])

  async function run(action: "submit" | "read") {
    if (active.current) return
    if (action === "submit") {
      if (typeof phase !== "object") return
      try {
        const { attemptKey } = phase
        if (window.sessionStorage.getItem(attemptKey) !== null) {
          setPhase("check")
          setMessage("Check the original receipt. Do not submit again.")
          return
        }
        window.sessionStorage.setItem(attemptKey, "1")
      } catch {
        setPhase("check")
        setMessage("Could not save the attempt flag. No request was sent.")
        return
      }
    }
    const controller = new AbortController()
    active.current = controller
    setPhase("busy")
    setMessage("Waiting for the API…")

    const firstRead = action === "read" && (phase === "start" || typeof phase === "object")
    function finish(text: string, next: Phase = "check") {
      clearTimeout(timeout)
      if (active.current !== controller) return
      active.current = null
      setPhase(next)
      setMessage(text)
    }
    function noReply() {
      if (firstRead) {
        finish("Could not read the report. Check the receipt again.", "start")
      } else {
        finish("Outcome unknown. Check the original receipt. Do not submit again.")
      }
    }

    const timeout = setTimeout(() => {
      noReply()
      controller.abort() // Stops waiting. The server may already have committed.
    }, 30_000)
    controller.signal.addEventListener("abort", () => clearTimeout(timeout), {
      once: true,
    })

    try {
      const options = { path, signal: controller.signal }
      const { data, headers, status } =
        action === "submit"
          ? await ReportsService.submit({ ...options, body })
          : await ReportsService.read(options)

      const expected = action === "submit" && data.state === "pending" ? 202 : 200
      if (status !== expected || headers["cache-control"] !== "no-store") {
        finish("Unexpected reply. Stop and check the API and original queue.")
      } else if (
        data.id !== path.key ||
        data.revision !== revision ||
        data.inputSha256 !== inputSha256
      ) {
        finish("Receipt mismatch. Stop and review the original request.")
      } else if (data.state === "pending" && !("result" in data)) {
        finish("Pending. Check again after the worker runs.")
      } else if (
        data.state === "succeeded" &&
        data.result?.minimumInvoices === 2 &&
        Object.keys(data.result).length === 1
      ) {
        finish("Matched 125 cents with 2 invoices.")
      } else {
        finish("Unexpected result. Stop and review the report.")
      }
    } catch (error) {
      const response = isAxiosError(error) ? error.response : undefined
      const status = response?.status
      if (
        firstRead &&
        status === 404 &&
        response?.headers["cache-control"] === "no-store"
      ) {
        const attemptKey = await availableKey(ownerId)
        if (!attemptKey) {
          finish("Check the original account and queue. Do not submit again.")
          return
        }
        finish(
          "No receipt for this user. Submit only for an approved first attempt. If a reply was lost, stop and check the user and queue.",
          { attemptKey },
        )
      } else if (status === 400 || status === 401 || status === 403) {
        finish(
          action === "read"
            ? "Check your sign-in and report access."
            : "Check your sign-in and the operator’s approval.",
        )
      } else if (status === 404 || status === 409) {
        finish("Check the signed-in owner, original queue and request ID.")
      } else if (isAxiosError(error) && !response) {
        noReply()
      } else {
        finish("Could not confirm the receipt. Check the API and original queue.")
      }
    }
  }

  return (
    <section className="mt-4 space-y-2">
      <h2>March invoice match</h2>
      <p>Match 125 cents against invoices of 50 and 75 cents.</p>
      <button
        type="button"
        className="mr-4 underline disabled:opacity-50"
        disabled={phase === "busy"}
        onClick={() => run("read")}
      >
        Check receipt
      </button>
      <button
        type="button"
        className="underline disabled:opacity-50"
        disabled={typeof phase !== "object"}
        onClick={() => run("submit")}
      >
        Submit approved report
      </button>
      <p role="status">{message}</p>
    </section>
  )
}
