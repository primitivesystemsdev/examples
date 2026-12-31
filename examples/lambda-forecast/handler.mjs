import { forecast } from "../netlify-forecast/forecast.mjs";

// Allow invocation only from the configured HTTP API and stage. Require its JWT
// authorizer (issuer, audience and route scope) on both routes. An event alone
// cannot prove who invoked Lambda. Supply a server-only read key for GET and a
// separate read+run key for POST. Never select a key from caller-supplied headers.
const reply = (statusCode, body) => ({
  statusCode,
  headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  body,
});
const fail = (status, state) => reply(status, JSON.stringify({ state }));
const present = value => typeof value === "string" && value.trim().length > 0;
const reserved = /^(?:x-forecast-.*|(?:x-(?:\w+-)*)?(?:owner|user|principal|identity|sub|subject|tenant|account|issuer|scopes?)(?:-id)?)$/i;

function canStart(context) {
  const ms = context?.getRemainingTimeInMillis?.();
  return Number.isFinite(ms) && ms >= 7000;
}

export function createForecastHandler({ issuer, apiId, stage, store, loadApproval, apiKey }) {
  return async (event, context) => {
    try {
      const gateway = event?.requestContext;
      const jwt = gateway?.authorizer?.jwt;
      const owner = jwt?.claims?.sub;
      const method = gateway?.http?.method;
      if (![issuer, apiId, stage].every(present) || event?.version !== "2.0" ||
          gateway?.apiId !== apiId || gateway.stage !== stage ||
          jwt?.claims?.iss !== issuer || !present(owner)) return fail(403, "forbidden");

      const read = method === "GET";
      if (!read && method !== "POST") return fail(405, "unsupported");
      const action = read ? "read" : "start";
      if (event.routeKey !== method + " /reports/{id}" ||
          (gateway.routeKey !== undefined && gateway.routeKey !== event.routeKey) ||
          !Array.isArray(jwt.scopes) || !jwt.scopes.includes("reports:" + action)) {
        return fail(403, "forbidden");
      }

      const id = event.pathParameters?.id;
      if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(id)) return fail(400, "invalid");
      const path = "/reports/" + id;
      if (Object.keys(event.pathParameters).length !== 1 ||
          (event.rawPath !== undefined && event.rawPath !== path && event.rawPath !== "/" + stage + path) ||
          event.rawQueryString || Object.keys(event.queryStringParameters ?? {}).length ||
          (event.body != null && event.body !== "") || event.isBase64Encoded ||
          Object.keys(event.headers ?? {}).some(h => reserved.test(h))) {
        return fail(400, "invalid");
      }
      if (!read && !canStart(context)) return fail(503, "unavailable");

      // The gateway selects the route. Only this adapter can set the action.
      const request = new Request("https://reports.invalid" + path, {
        method, headers: read ? {} : { "x-forecast-action": "start" },
      });
      let shortOnTime = false;
      let claiming = false;
      async function authorize(_, key, verb) {
        if (key !== id || verb !== action) return null;
        const grant = await loadApproval({ id, owner, action });
        if (grant?.id !== id || grant.owner !== owner ||
            (grant.action !== undefined && grant.action !== action)) return null;
        // forecast calls us again after the claim, immediately before submission.
        if (!read && !canStart(context)) {
          shortOnTime = true;
          return null;
        }
        return grant;
      }

      // A slow preflight must not leave a claim we already know we cannot send.
      // After submission always try to persist the receipt, even on a tight clock.
      const guarded = {
        getWithMetadata: (...args) => store.getWithMetadata(...args),
        setJSON(key, row, guard) {
          if (guard.onlyIfNew && !canStart(context)) {
            shortOnTime = true;
            return { modified: false };
          }
          if (guard.onlyIfNew) claiming = true;
          return store.setJSON(key, row, guard);
        },
      };
      const response = await forecast(request, { params: { id } }, { store: guarded, authorize, apiKey });
      if (shortOnTime && !claiming) return fail(503, "unavailable");
      return reply(response.status, await response.text());
    } catch {
      return fail(503, "unknown");
    }
  };
}
