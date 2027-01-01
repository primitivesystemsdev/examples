"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Trial from "./Trial.jsx";

// Only wrap terms recovered by Review.jsx for this operator. A UI lock cannot
// replace the Server Action's permission checks and durable claim.
export default function Approval({ children, id, viewKey, reviewSha256, maxCreditMicroUsd, approveAction, checkAction }) {
  const scope = JSON.stringify([viewKey, id, reviewSha256, maxCreditMicroUsd]);
  const [original] = useState(scope);
  const closed = useRef(false);
  const [phase, setPhase] = useState("review");
  const [agreed, setAgreed] = useState(false);
  // Never carry consent across a changed review or a hidden React Activity.
  useLayoutEffect(() => () => setAgreed(false), [scope]);

  // A history restore can resume this page without remounting it or refreshing access.
  useLayoutEffect(() => {
    function restored(event) {
      if (!event.persisted) return;
      closed.current = true;
      setPhase("stale");
    }
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  if (phase === "stale" || scope !== original || typeof viewKey !== "string" || !viewKey.trim() || !children ||
      typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id) ||
      typeof reviewSha256 !== "string" || !/^[a-f0-9]{64}$/.test(reviewSha256) ||
      !Number.isSafeInteger(maxCreditMicroUsd) || maxCreditMicroUsd <= 0 ||
      typeof approveAction !== "function" || typeof checkAction !== "function") {
    return <p role="alert">Approval unavailable. Check access and the original report. Do not resend.</p>;
  }

  async function close(spend) {
    if (closed.current || (spend && !agreed)) return;
    closed.current = true; // Lock before the first await, including a second click in this render.
    setPhase(spend ? "attempted" : "check");
    if (spend) {
      try {
        const reply = await approveAction(id, reviewSha256);
        // Only "accepted" confirms a run. Even "blocked" can follow a saved claim.
        // Never reopen a panel that a history restore closed while waiting.
        if (reply?.status === "accepted") setPhase(now => now === "attempted" ? "accepted" : now);
      } catch {
        // A lost reply leaves the outcome uncertain. Only the read-only check can resolve it.
      }
    }
  }

  if (phase !== "review") return (
    <>
      <p role="status">{phase === "attempted"
        ? "Approval attempted. It may still be in progress. Check this request only. Do not approve again."
        : phase === "accepted" ? "Run accepted. Check this request for the result. Do not approve again."
        : "Approval closed. Check this request only."}</p>
      <Trial id={id} viewKey={viewKey} checkAction={checkAction} />
    </>
  );

  return (
    <>
      {children}
      <label>
        <input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} />{" "}
        I verified these terms and the original input. Nobody has tried to approve this request.
      </label>
      <p>
        <button type="button" disabled={!agreed} onClick={() => close(true)}>
          Spend credit on one run (estimated hold {maxCreditMicroUsd} micro-USD)
        </button>{" "}
        <button type="button" onClick={() => close(false)}>Close approval without spending</button>
      </p>
    </>
  );
}
