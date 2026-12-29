// For a selected entry from the signed-in user's Express export history.
// Rebuild on every sign-in. The server checks current access on both GETs.
export function monthlyDownloads(send, currentView, downloadCSV) {
  const view = currentView();
  function checkView() {
    if (typeof view !== "string" || !view || currentView() !== view) {
      throw new Error("Account changed. Check the export in the original account.");
    }
  }

  return {
    async downloadMonthlyExport({ ref, month }) {
      if (typeof ref !== "string" || typeof month !== "string" ||
          !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(ref) ||
          !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Select a saved report.");

      async function read(part) {
        checkView();
        const reply = await send(`/exports/saved/${ref}/${part}`, {
          method: "GET", mode: "same-origin", credentials: "same-origin",
          redirect: "error", cache: "no-store",
        });
        checkView();
        if (reply.status !== 200) throw new Error("Check the original account and report.");
        return reply;
      }

      const receipt = await (await read("status")).json();
      checkView();
      if (receipt?.month !== month) throw new Error("Report month changed.");
      if (receipt.status === "pending") return { status: "pending" };

      // Bound the buffer before reading the body, even for compressed responses.
      const { rows, bytes, sha256 } = receipt;
      if (receipt.status !== "succeeded" || !Number.isSafeInteger(rows) || rows < 0 ||
          !Number.isSafeInteger(bytes) || bytes < 1 || bytes > 4 * 1024 * 1024 ||
          typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256)) throw new Error("Check the receipt and file size.");
      const file = await read("file");
      if (!/^text\/csv(?:;|$)/i.test(file.headers.get("Content-Type"))) throw new Error("Expected CSV.");
      const data = new Uint8Array(bytes);
      let used = 0;
      for await (const chunk of file.body) {
        checkView();
        if (used + chunk.length > bytes) throw new Error("CSV exceeds the saved size.");
        data.set(chunk, used);
        used += chunk.length;
      }
      const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
      if (used !== bytes || Array.from(digest, n => n.toString(16).padStart(2, "0")).join("") !== sha256) {
        throw new Error("CSV differs from the saved receipt.");
      }
      checkView();
      const csv = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data);
      downloadCSV(csv, `export-${month}`);
      return { status: "download-started", month, rows, bytes, sha256 };
    },
  };
}
