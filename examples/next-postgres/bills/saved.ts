export type View =
  | { status: "idle" | "checking" | "denied" | "missing" | "conflict" | "pending" | "failed" | "unknown" }
  | { status: "succeeded"; overdue: number };

// Copy only the expected fields. Anything else is unknown.
function read(reply: unknown): View {
  if (reply && typeof reply === "object" && "status" in reply) {
    const { status } = reply;
    switch (status) {
      case "denied": case "missing": case "conflict": case "pending": case "failed":
        return { status };
      case "succeeded":
        if ("overdue" in reply) {
          const { overdue } = reply;
          if (typeof overdue === "number" && Number.isSafeInteger(overdue) && overdue >= 0) {
            return { status, overdue };
          }
        }
    }
  }
  return { status: "unknown" };
}

/** Use one control per mounted statement. It only runs the request you pass in. */
export function savedCheck(request: () => Promise<unknown>, show: (view: View) => void) {
  type Attempt = { timer?: ReturnType<typeof setTimeout> };
  let active: Attempt | null = null;

  async function check() {
    if (active) return;
    const attempt: Attempt = {};
    active = attempt;

    function finish(view: View) {
      if (active !== attempt) return; // Cancelled, timed out or replaced.
      active = null;
      show(view);
    }

    show({ status: "checking" });
    attempt.timer = setTimeout(() => finish({ status: "unknown" }), 30_000);
    try {
      finish(read(await request()));
    } catch {
      finish({ status: "unknown" });
    } finally {
      clearTimeout(attempt.timer);
    }
  }

  // Later checks still work: React can run cleanup and then show the same component again.
  function cancel() {
    if (active) clearTimeout(active.timer);
    active = null;
    show({ status: "idle" });
  }

  return { check, cancel };
}
