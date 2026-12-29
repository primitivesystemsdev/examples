<script>
  let { data, form } = $props();
</script>

<svelte:head><title>Invoice CSV import</title></svelte:head>

<main>
  <h1>Invoice CSV import</h1>
  <p>Using <code>stream/{data.id}.csv</code> in your private worker folder.</p>
  <p>Already tried saving? Check progress first. Neither button imports invoices.</p>
  <form method="POST" action="?/check"><button>Check progress</button></form>
  <p role="status">{form?.message ?? "Ready to check."}</p>
  {#if form && "more" in form && form.more}
    <p>In the worker folder, set CSV_IMPORT_FILE to the original path and review</p>
    <pre>node stream/approval.mjs review {data.id} "$CSV_IMPORT_FILE"</pre>
    <p>Confirm the total before approving a range in the terminal. Lost a reply?
      Retry only the original range. The next range needs a separate decision.</p>
  {:else if !form}
    <p>Only for a new import, verify the staged copy against the original file first.</p>
    <form method="POST" action="?/save"><button>Save request</button></form>
  {/if}
</main>
