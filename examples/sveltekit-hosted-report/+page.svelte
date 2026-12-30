<script>
  let { data, form } = $props();
</script>

<svelte:head>
  <title>Check a latency report</title>
</svelte:head>

<main>
  <h1>Latency report</h1>
  {#if data.id}
    <p>Report ID <code>{data.id}</code></p>
    {#if form?.id === data.id}
      <p role="status">{form.message}</p>
    {:else if form}
      <p>Reopen the original report link.</p>
    {/if}
    <form method="POST">
      <input type="hidden" name="id" value={data.id} />
      <button>Check result</button>
    </form>
    <p>Lost the reply? Check this ID again. Checking never starts another run.</p>
  {:else}
    <p>Invalid report ID. Reopen the original report link.</p>
  {/if}
</main>

<style>
  main { max-width: 36rem; margin: 10vh auto; padding: 1rem; font: 1rem/1.5 system-ui, sans-serif; }
  code { overflow-wrap: anywhere; }
  button { font: inherit; padding: 0.5rem 1rem; cursor: pointer; }
</style>
