import { orderReport, reportPath, type ReportState } from "../client.ts";

const waitMs = 60_000; // Covers both reads and the stream.

/** The last confirmed report. If watching is false and it is pending or unknown, offer a manual confirm(). */
export type WatchState = { report: ReportState; watching: boolean };

/** Validate the pair first. Return this cleanup from useEffect. Key by session, ID and month. */
export function watchReport(id: string, month: string, onState: (state: WatchState) => void): () => void {
  const { confirm } = orderReport(id, month);
  const controller = new AbortController();
  const { signal } = controller;
  let report: ReportState = { status: "unknown" };
  let source: EventSource | undefined;

  function closeStream() {
    source?.close();
    source = undefined;
  }

  function stop() {
    controller.abort();
    clearTimeout(timer);
    window.removeEventListener("pagehide", finish);
    closeStream();
  }

  function finish() {
    stop();
    onState({ report, watching: false });
  }

  async function read(final: boolean) {
    try {
      report = await confirm(signal);
    } catch {
      return; // confirm() only rejects after an abort.
    }
    if (signal.aborted) return;
    if (final || report.status !== "pending") return finish();
    try {
      source = new EventSource(reportPath + "/" + id + "?watch=1");
    } catch {
      return finish(); // This browser cannot watch.
    }
    for (const type of ["pending", "check", "message", "error"]) source.addEventListener(type, onEvent);
    onState({ report, watching: true });
  }

  // Events are hints. Only confirm() supplies a status or result.
  function onEvent({ type, data }: MessageEvent) {
    if (!source) return; // Already closed. Ignore a repeated or late event.
    if (type === "error" && source.readyState === source.CONNECTING) return; // Normal reconnect.
    if (type === "pending" && data === "pending") return;
    if (type !== "check" || data !== "check") return finish();
    closeStream();
    void read(true);
  }

  const timer = setTimeout(finish, waitMs);
  // Report the stop too, so a page restored from the back/forward cache can offer confirm().
  window.addEventListener("pagehide", finish);
  void read(false);
  return stop;
}
