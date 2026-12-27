import { isAxiosError } from "axios"
import { useLayoutEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"

import { ReportsService, type reportsSubmitData } from "@/client"

// Reject a stale SQLite client. It requires a batch on submit at the same URL.
const lookup = { path: { key: "march" } } satisfies Pick<
  reportsSubmitData,
  "body" | "path"
>
const revision =
  "c30f883cd0d825adebbfa73f635be3e89ac3d5fa3bfb42c727e70d6f8bd30407"
const inputSha256 =
  "db9a9e44052b8ed579e7166d357fa98fde984fea07fc7d48c1010d4ba6d49879"
const initial = "Check the report you already submitted."
const unexpected =
  "Unexpected reply. Stop and ask the operator to check the API release and saved report."
const unknown =
  "Could not confirm the report. Try again when the API is back. If this continues, ask the operator to check the API and your account."

export default function SavedMarchReport({
  viewKey,
}: {
  viewKey: string | null
}) {
  const [sessionChanged, setSessionChanged] = useState(false)
  useLayoutEffect(() => {
    function onStorage({ key }: StorageEvent) {
      if (key !== "access_token" && key !== null) return
      // The template can still have the previous user cached. Unmount and
      // cancel their check before another click or a late reply can land.
      flushSync(() => setSessionChanged(true))
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  if (typeof viewKey !== "string" || !viewKey.trim()) return null
  if (sessionChanged) {
    return (
      <p role="status">Sign-in changed. Reload the dashboard to check again.</p>
    )
  }
  // A new access revision discards the old result and any active check.
  return <Report key={viewKey} />
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function describeReply(data: unknown) {
  if (
    isRecord(data) &&
    typeof data.id === "string" &&
    typeof data.revision === "string" &&
    typeof data.inputSha256 === "string"
  ) {
    if (
      data.id !== lookup.path.key ||
      data.revision !== revision ||
      data.inputSha256 !== inputSha256
    ) {
      return "Receipt mismatch. Stop and ask the operator to compare it with the original approval."
    }
    if (data.state === "pending" && !("result" in data)) {
      return "Pending. The report is saved. Check again after the worker runs."
    }
    if (
      data.state === "succeeded" &&
      isRecord(data.result) &&
      Object.keys(data.result).length === 1 &&
      data.result.minimumInvoices === 2
    ) {
      return "Matched 125 cents with 2 invoices."
    }
  }
  return unexpected
}

function describeError(error: unknown) {
  const status = isAxiosError(error) ? error.response?.status : undefined
  if (status === 400) {
    return "Ask the operator to check that your original account is active."
  }
  if (status === 401 || status === 403) {
    return "Sign in again with the original account. If that fails, ask the operator to check your report access."
  }
  if (status === 404) {
    return "Could not find the report or account. Do not submit again. Ask the operator to check the original account and database."
  }
  return unknown
}

function Report() {
  const [message, setMessage] = useState<string | null>(initial)
  const active = useRef<AbortController | null>(null)

  useLayoutEffect(() => {
    return () => {
      active.current?.abort()
      active.current = null
      setMessage(initial) // Also clear a view hidden by React Activity.
    }
  }, [])

  async function check() {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    setMessage(null)

    function finish(next: string) {
      clearTimeout(timeout)
      if (active.current !== controller) return
      active.current = null
      setMessage(next)
    }
    const timeout = setTimeout(() => {
      finish(unknown)
      controller.abort()
    }, 30_000)

    controller.signal.addEventListener("abort", () => clearTimeout(timeout), {
      once: true,
    })

    try {
      const { data, headers, status } = await ReportsService.read({
        ...lookup,
        signal: controller.signal,
      })
      finish(
        status === 200 && headers["cache-control"] === "no-store"
          ? describeReply(data)
          : unexpected,
      )
    } catch (error) {
      finish(describeError(error))
    }
  }

  return (
    <section className="mt-4 space-y-2">
      <h2>Saved March invoice match</h2>
      <p>Match 125 cents against invoices of 50 and 75 cents.</p>
      <button
        type="button"
        className="underline disabled:opacity-50"
        disabled={message === null}
        onClick={check}
      >
        Check saved report
      </button>
      <p role="status">{message ?? "Checking the saved report…"}</p>
    </section>
  )
}
