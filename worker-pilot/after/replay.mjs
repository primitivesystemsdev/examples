// Teaching model of a Next.js report POST that returns 202. It runs no server, database or worker.
// callback puts the report itself in after(). worker commits the request to Postgres before 202.
// Stages are "normal", "restart" (stops after 202, before after() runs) and "lost" (stops before both).
// A healthy separate worker always finishes the job. A "different" account switches just before confirming.
export function replay(stage, account) {
  if (!["normal", "restart", "lost"].includes(stage)) {
    throw new TypeError('stage must be "normal", "restart" or "lost"');
  }
  if (!["same", "different"].includes(account)) {
    throw new TypeError('account must be "same" or "different"');
  }

  const delivered = stage !== "lost";
  const ran = stage === "normal";
  const sameOwner = account === "same";
  const [web, saved] = {
    normal: [
      "The browser gets 202 and the callback runs.",
      "The browser gets 202. A worker picks up the request.",
    ],
    restart: [
      "The browser gets 202. The app stops before the callback starts.",
      "The browser gets 202. The app stops with the request already saved.",
    ],
    lost: [
      "The app stops before sending 202 or running the callback.",
      "The app stops before sending 202. The request is already saved.",
    ],
  }[stage];

  const action = sameOwner ? "" : "Switch back to the original account. ";
  const timing = stage === "normal" ? "Send" : "Once the app is back, send";
  return {
    receipt: delivered ? "The browser received 202 Accepted." : "The browser never got a receipt.",
    callback: {
      status: ran ? "ran" : "lost",
      steps: [
        "The route schedules the report in after().",
        web,
        ran
          ? "The report finishes. There’s no saved request to check later."
          : "The callback is gone. There’s no saved request to pick up.",
      ],
    },
    worker: {
      status: sameOwner ? "ready" : "hidden",
      steps: [
        "The route saves the request ID and month in Postgres.",
        saved,
        sameOwner
          ? "The worker finishes. You see five orders and two discrepancies."
          : "The worker finishes. This account gets 404 with no report data.",
      ],
    },
    next: `${action}${timing} POST /reports/requests/confirm with the original ID and month. Don’t submit a new job.`,
  };
}
