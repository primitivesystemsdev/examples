const expected: Record<number, string[]> = {
  200: ["succeeded", "failed"],
  202: ["pending"],
  403: ["denied"],
  404: ["missing"],
  409: ["conflict"],
  503: ["unknown"],
};

/** Reads a saved request and never starts one. Pass the reply through savedCheck before showing it. */
export async function checkBills(id: unknown): Promise<unknown> {
  // Keep this ID rule the same as overdue.ts.
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) {
    return { status: "denied" };
  }

  try {
    const response = await fetch(`/api/bills/${id}`, {
      method: "GET",
      mode: "same-origin",
      credentials: "same-origin",
      headers: { accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(20_000), // End before savedCheck's 30-second limit.
    });
    const type = response.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
    if (type !== "application/json") return { status: "unknown" };
    const reply = await response.json();
    if (expected[response.status]?.includes(reply?.status)) return reply;
  } catch {
    // A lost, late or non-JSON reply says nothing about the saved request.
  }
  return { status: "unknown" };
}
