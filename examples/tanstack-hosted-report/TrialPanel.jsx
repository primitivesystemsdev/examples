import { useLayoutEffect, useRef, useState } from "react";
import Trial from "../next-hosted-report/Trial.jsx";

const sha = /^[a-f0-9]{64}$/;
const terms = {
  name: ["Job", /^(?!calculation$)[a-z][a-z0-9-]{0,30}$/],
  baseUrl: ["Service", /^https:\/\/primitivesystems\.dev$/],
  environment: ["Environment", /^development$/],
  backend: ["Backend", /^aws$/],
  workspaceId: ["Workspace", /^ws_[a-f0-9]{32}$/],
  projectId: ["Project", /^prj_[a-f0-9]{32}$/],
  versionId: ["Version", /^ver_[a-f0-9]{32}$/],
  digest: ["Bundle SHA-256", sha],
  inputSha256: ["Input SHA-256", sha],
  resultSha256: ["Saved result SHA-256", sha],
  reviewSha256: ["Review SHA-256", sha],
};
const others = ["timeoutSeconds", "maxAttempts", "reservedSeconds", "maxCreditMicroUsd", "inputEnvelope"];
const usd = micro => "USD " + (micro / 1e6).toFixed(4);

// Checks the review's shape and limits only. The server decides permission and freshness.
function usable(r) {
  return r !== null && typeof r === "object" && !Array.isArray(r) &&
    Object.keys(r).every(key => Object.hasOwn(terms, key) || others.includes(key)) &&
    Object.entries(terms).every(([key, [, pattern]]) => typeof r[key] === "string" && pattern.test(r[key])) &&
    (r.inputEnvelope === undefined || r.inputEnvelope === "items") &&
    Number.isSafeInteger(r.timeoutSeconds) && r.timeoutSeconds >= 30 && r.timeoutSeconds <= 120 &&
    r.maxAttempts === 1 && r.reservedSeconds === r.timeoutSeconds + 60 &&
    r.maxCreditMicroUsd === r.reservedSeconds * 100;
}

async function post(body) {
  const response = await fetch("/api/report-trials", {
    method: "POST", headers: { "Content-Type": "application/json" },
    credentials: "same-origin", redirect: "error", cache: "no-store", body: JSON.stringify(body),
  });
  // An HTTP error says nothing about whether the server claimed the request.
  return response.status === 200 ? response.json() : { status: "unverified" };
}

// Omit review by default. Supply it only for this id, before any approval attempt.
export default function TrialPanel({ id, viewKey, review }) {
  const used = useRef(new Map()); // Keeps a scope closed if props change away and back.
  if (typeof viewKey !== "string" || !viewKey.trim()) return null;
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) {
    return <p role="alert">Report check unavailable.</p>;
  }
  // Replacing or removing the review must never reopen an attempted approval.
  const scope = JSON.stringify([viewKey, id]);
  const offer = usable(review) ? review : null;
  const key = JSON.stringify([scope, offer?.reviewSha256, offer?.versionId, offer?.maxCreditMicroUsd]);
  return <Panel key={key} id={id} viewKey={viewKey} offer={offer} scope={scope} used={used}
    rejected={review != null && !offer} />;
}

function Panel({ id, viewKey, offer, scope, used, rejected }) {
  const [review] = useState(() => offer && { ...offer });
  const [agreed, setAgreed] = useState(false);
  const [phase, setPhase] = useState(() => used.current.get(scope) ?? "open");
  const attempt = useRef(null);
  const status = useRef(null);

  // Runs on unmount and Activity hide. The request may still reach the server, so approval stays closed.
  useLayoutEffect(() => () => {
    clearTimeout(attempt.current?.timer);
    attempt.current = null;
    setAgreed(false);
    setPhase(now => now === "sending" ? "sent" : now);
  }, []);

  async function check(requestId) {
    if (attempt.current) throw Error("Approval in progress.");
    if (!used.current.has(scope)) {
      used.current.set(scope, "checked");
      setPhase("checked");
    }
    return post({ action: "check", id: requestId });
  }

  async function approve() {
    if (!review || !agreed || used.current.has(scope)) return;
    used.current.set(scope, "sent"); // Lock before sending, without waiting for a render.
    const mine = {};
    attempt.current = mine;
    const finish = () => {
      if (attempt.current !== mine) return; // Hidden, unmounted or already timed out.
      clearTimeout(mine.timer);
      attempt.current = null;
      setPhase("sent");
    };
    mine.timer = setTimeout(finish, 30_000);
    setPhase("sending");
    status.current?.focus();
    try {
      await post({ action: "approve", id, reviewSha256: review.reviewSha256 });
    } catch {
      // Always check the record, even if the reply was lost.
    }
    finish();
  }

  const text = {
    open: review ? "Checking the report first closes this approval option." : "Check only.",
    sending: "Sending one approval. Waiting for a reply…",
    sent: "Approval was attempted. Check this request below to find out what happened. Do not approve it again.",
    checked: review ? "Approval is closed here because a check was started." : "Check only.",
  }[phase];

  return (
    <section aria-label="Hosted and saved result comparison" style={{ overflowWrap: "anywhere" }}>
      {rejected && <p>The supplied review cannot be used for approval. You can only check this request.</p>}
      {review && (
        <fieldset disabled={phase !== "open"} style={{ minWidth: 0 }}>
          <legend>Approve one development run</legend>
          <dl>
            <div><dt>Request</dt><dd><code>{id}</code></dd></div>
            {Object.entries(terms).map(([key, [label]]) => (
              <div key={key}><dt>{label}</dt><dd><code>{review[key]}</code></dd></div>
            ))}
            {review.inputEnvelope && <div><dt>Input envelope</dt><dd><code>{review.inputEnvelope}</code></dd></div>}
            <div><dt>Limits</dt>
              <dd>{review.timeoutSeconds} second timeout, 1 attempt, {review.reservedSeconds} seconds reserved</dd></div>
            <div><dt>Reviewed credit limit</dt><dd>{usd(review.maxCreditMicroUsd)}</dd></div>
          </dl>
          <p>The project is checked again before submission. The active version or rate can still change. If you need a guaranteed cap, stop here.</p>
          <label>
            <input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} />{" "}
            I reviewed this request, target, digests and credit estimate.
          </label>
          <p><button type="button" disabled={!agreed} onClick={approve}>
            Approve one paid run
          </button></p>
        </fieldset>
      )}
      <p ref={status} role="status" tabIndex={-1}>{text}</p>
      {phase !== "sending" && <Trial id={id} viewKey={viewKey} checkAction={check} />}
    </section>
  );
}
