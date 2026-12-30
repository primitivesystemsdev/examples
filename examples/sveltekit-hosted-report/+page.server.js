import { fail } from "@sveltejs/kit";

export const prerender = false;
export const ssr = true;
export const csr = false;

const slug = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const headers = { "cache-control": "private, no-store" };
const messages = {
  missing: "No report is available for this ID.",
  pending: "The report is still in progress. Check again later.",
  prepared: "The request was prepared. There’s no confirmed run yet.",
  unknown: "We couldn’t confirm the status. Check this ID again.",
  failed: "The report failed. Review the original run.",
  different: "The run doesn’t match the approved report.",
  unverified: "We couldn’t verify this result."
};

/** @param {import("@sveltejs/kit").RequestEvent<{ id: string }>} event */
export function load({ params, request, setHeaders }) {
  // The action already set this header when Kit renders a POST response.
  if (request.method !== "POST") setHeaders(headers);
  return { id: slug.test(params.id) ? params.id : null };
}

/** @satisfies {import("@sveltejs/kit").Actions<{ id: string }>} */
export const actions = {
  async default({ params: { id }, request, locals, setHeaders }) {
    setHeaders(headers);
    const fields = await request.formData().catch(() => null);
    const ids = fields?.getAll("id");
    if (!slug.test(id) || ids?.length !== 1 || ids[0] !== id) {
      return fail(400, { id: null, message: "Reopen the original report link." });
    }

    try {
      const result = await locals.checkLatency(id);
      const { status } = result;
      if (status !== "matched") {
        const message = typeof status === "string" && Object.hasOwn(messages, status)
          ? messages[status] : messages.unverified;
        return { id, message };
      }
      const { requests, p95Ms, overBudget } = result;
      if (!Number.isSafeInteger(requests) || requests < 1 ||
          !Number.isFinite(p95Ms) || p95Ms < 0 ||
          !Number.isSafeInteger(overBudget) || overBudget < 0 || overBudget > requests) {
        return { id, message: messages.unverified };
      }
      return { id, message: `${requests} requests. p95 ${p95Ms} ms. ${overBudget} over budget.` };
    } catch {
      return { id, message: messages.unknown };
    }
  }
};
