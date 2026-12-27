// src/routes/api.report-trials.ts. Keep session and database access on the server.
import { createFileRoute } from "@tanstack/react-router";
import { handleTrial } from "../../examples/tanstack-hosted-report/trials.server.mjs";
import { authorize, query, reportOrigin } from "../lib/report-trials.server";

export const Route = createFileRoute("/api/report-trials")({
  server: {
    handlers: {
      // The handler accepts only POST. Catch other verbs here to avoid page rendering.
      ANY: ({ request }) => handleTrial(request, { authorize, query, reportOrigin }),
    },
  },
});
