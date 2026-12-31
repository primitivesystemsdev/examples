// Call inside a private Server Component. Keep the records and callbacks on the server.
import { recoverReview, reviewFromHandoff } from "./report.mjs";

export async function reviewTerms({ owner, id, authorize, loadSample, loadHandoff, query, approval }) {
  const stop = (
    <p role="alert">
      Review unavailable. Do not approve. Check access and the original records.
      If approval was attempted or you are unsure, only check the original request.
    </p>
  );
  let review;
  try {
    if (typeof owner !== "string" || !owner.trim() || typeof id !== "string" || !id ||
        await authorize(id) !== owner) return stop;
    // Recover the exact prepared row for this owner and ID. Never relabel a supplied review.
    if (loadHandoff !== undefined) {
      if (loadSample !== undefined || approval !== undefined) return stop;
      review = await reviewFromHandoff(query, { ...await loadHandoff(), owner, id });
    } else {
      review = await recoverReview(query, { ...await loadSample(), owner, id });
    }
    if (await authorize(id) !== owner) return stop;
  } catch {
    return stop;
  }

  const { name, timeoutSeconds, reservedSeconds, maxCreditMicroUsd } = review;
  const records = [
    ["Owner ID", owner],
    ["Request ID", id],
    ["Workspace", review.workspaceId],
    ["Project", review.projectId],
    ["Version", review.versionId],
    ["Bundle digest", review.digest],
    ["Original input SHA-256", review.inputSha256],
    ["Saved answer SHA-256", review.resultSha256],
    ["Review SHA-256", review.reviewSha256],
  ];

  const terms = (
    <section aria-label="Saved report review" style={{ overflowWrap: "anywhere" }}>
      <h2>Review one paid development run</h2>
      <p>
        If anyone may have tried to approve this request, stop here.
        Use <strong>Check report</strong> on the original request. An approval may still be in progress.
      </p>
      <p>
        Approval sends the saved input to <code>{name}</code> on Primitive Systems.
        {review.inputEnvelope === "items" && " The original list goes inside the items field."}
        {" "}One attempt can run for up to {timeoutSeconds} seconds.
      </p>
      <p>
        The saved estimate shows a maximum hold of <strong>${(maxCreditMicroUsd / 1_000_000).toFixed(6)} USD</strong>
        {" "}({maxCreditMicroUsd} micro-USD) for {reservedSeconds} seconds including 60 seconds of startup allowance.
        This review reserves nothing. The charge settles after the run, even if the answer differs.
      </p>
      <p>
        The saved deployment recorded this version as active. Approval rechecks the version, estimate and balances.
        Price and version can still change before submission. Stop if you need a guaranteed price or version.
      </p>
      <dl>
        {records.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd><code><bdi>{value}</bdi></code></dd>
          </div>
        ))}
      </dl>
      <p>
        Verify the owner, request, original input and all values against your private records.
        Keep this review SHA-256 with the decision. Only approve separately if you agree to send
        this input and spend credit. Afterward, only <code>matched</code> confirms the saved answer.
      </p>
    </section>
  );

  // Read-only unless the operator view supplies the controls and both Server Actions.
  if (approval === undefined) return terms;
  const { Panel, viewKey, approveAction, checkAction } = approval ?? {};
  if (!Panel || typeof approveAction !== "function" || typeof checkAction !== "function") return stop;
  return (
    <Panel id={id} viewKey={viewKey} reviewSha256={review.reviewSha256} maxCreditMicroUsd={maxCreditMicroUsd}
      approveAction={approveAction} checkAction={checkAction}>
      {terms}
    </Panel>
  );
}
