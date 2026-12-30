<script lang="ts">
  import { onMount } from "svelte";
  import { orderReport, type ReportState } from "./order-report.ts";

  type Status = ReportState["status"] | "idle" | "saving" | "checking";
  const messages: Record<Status, string> = {
    idle: "This page hasn’t sent anything yet.",
    saving: "Saving your request…",
    checking: "Checking. Nothing will be saved…",
    pending: "Your request is saved and waiting for the worker. Check again when the button unlocks.",
    missing: "No saved request is visible. A recent save may still be arriving, so wait and check again. If you never clicked Save, reload to start.",
    unknown: "The reply was lost or unclear. An earlier save may have worked. Check without saving.",
    succeeded: "Your November report is ready.",
    failed: "Your request was saved, but the report failed. Saving again won’t rerun it.",
    conflict: "This report ID belongs to a different request. Stop and check the demo setup.",
    rejected: "The server refused this request. Check the demo account and setup, then reload.",
  };
  // Fixed public demo values. The server decides who owns the report.
  const report = orderReport("november", "2026-11");
  const life = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let heading = $state<HTMLHeadingElement>();
  let ready = $state(false), approved = $state(false);
  let status = $state<Status>("idle");
  let code = $state(0), wait = $state(0);
  let totals = $state<{ label: string; value: number }[]>([]);
  const busy = $derived(status === "saving" || status === "checking");
  const canCheck = $derived(!["succeeded", "failed", "conflict", "rejected"].includes(status));

  onMount(() => {
    ready = true;
    // Back can restore an old screen after logout. Start with a fresh page instead.
    addEventListener("pageshow", (event) => { if (event.persisted) location.reload(); }, { signal: life.signal });
    return () => { life.abort(); clearTimeout(timer); };
  });

  // Count down locally. This never sends a request.
  function holdFor(header: string | null) {
    const value = header ?? "";
    const seconds = /^\d+$/.test(value) ? Number(value) : (Date.parse(value) - Date.now()) / 1000;
    const until = performance.now() + (Number.isNaN(seconds) ? 5 : Math.max(seconds, 1)) * 1000;
    const tick = () => {
      const left = until - performance.now();
      wait = Math.max(0, Math.ceil(left / 1000));
      if (wait) timer = setTimeout(tick, Math.min(left, 1000));
    };
    tick();
  }

  async function run(save: boolean) {
    if (!ready || busy || wait || !canCheck || (save && (status !== "idle" || !approved))) return;
    status = save ? "saving" : "checking";
    heading?.focus(); // The clicked button is about to be disabled or removed.
    let next: ReportState = { status: "unknown" };
    try {
      const signal = AbortSignal.any([life.signal, AbortSignal.timeout(15_000)]);
      next = await (save ? report.saveOnce(signal) : report.confirm(signal));
    } catch { /* A timeout stays unknown. It never permits another save. */ }
    if (life.signal.aborted) return;
    if (next.status === "pending") holdFor(next.retryAfter);
    if (next.status === "rejected") code = next.code;
    if (next.status === "succeeded") {
      const { ordersChecked, exceptions, overpaidCents, underpaidCents } = next.result;
      totals = [
        { label: "Orders checked", value: ordersChecked }, { label: "Orders to review", value: exceptions.length },
        { label: "Cents overpaid", value: overpaidCents }, { label: "Cents underpaid", value: underpaidCents },
      ];
    }
    status = next.status;
  }
</script>

<section aria-labelledby="november-title">
  <h1 id="november-title" tabindex="-1" bind:this={heading}>November 2026 report</h1>
  <p role="status">{messages[status]}{status === "rejected" ? ` Code ${code}.` : ""}</p>
  {#if totals.length}
    <dl>
      {#each totals as total (total.label)}
        <div><dt>{total.label}</dt><dd>{total.value.toLocaleString("en-US")}</dd></div>
      {/each}
    </dl>
  {/if}
  {#if status === "idle"}
    <form onsubmit={(event) => { event.preventDefault(); void run(true); }}>
      <h2>First time here?</h2>
      <label><input type="checkbox" autocomplete="off" bind:checked={approved} disabled={!ready} /> I approve saving one November request.</label>
      <button class="save" disabled={!ready || !approved}>Save report request</button>
    </form>
  {/if}
  {#if canCheck}
    <div class="check">
      <h2>Already saved, or lost the reply?</h2>
      <p>Look for the original request. This saves nothing.</p>
      <button type="button" disabled={!ready || busy || wait > 0} onclick={() => run(false)}>{wait ? `Check again in ${wait}s` : "Check without saving"}</button>
    </div>
  {/if}
</section>

<style>
  section { max-width: 32rem; margin: 2rem auto; padding: 1.25rem; border: 1px solid #cbd5d1; border-radius: .75rem; background: #fff; color: #17211d; font: 1rem/1.5 system-ui, sans-serif; }
  h1 { margin: 0; font-size: 1.375rem; } h2 { margin: 0 0 .5rem; font-size: 1rem; } p { margin: .5rem 0 1rem; }
  form, .check { padding: 1rem 0; border-top: 1px solid #dfe6e3; } .check { padding-bottom: 0; }
  label { display: flex; gap: .5rem; align-items: center; min-height: 2.75rem; } input { width: 1.25rem; height: 1.25rem; accent-color: #14532d; }
  button { width: 100%; min-height: 2.75rem; border: 1px solid #14532d; border-radius: .5rem; background: #fff; color: #14532d; font: inherit; font-weight: 600; cursor: pointer; }
  .save { background: #14532d; color: #fff; } button:disabled { opacity: .55; cursor: not-allowed; }
  :is(button, input):focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
  dl { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; margin: 0; } dl div { padding: .75rem; border-radius: .5rem; background: #f0f5f2; }
  dt { font-size: .875rem; } dd { margin: 0; font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
</style>
