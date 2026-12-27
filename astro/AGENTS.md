# Check the Astro link review

Follow the [local setup](README.md#try-it-locally) in this directory. Run `npm run build && npm test` to check recovery after a lost reply and isolation between sessions.

For the form, use `npm run dev`. It builds once and starts `serve.mjs` on loopback. That server supplies `locals.jobs`, which plain `astro dev` leaves unset. Restart after edits.

The demo uses the Primitive SDK with an in-memory job service. Keep the same input and request key during local recovery. A hosted retry can start a billable run if the first request never arrived.

To finish a review after Astro stops, follow the [optional SQLite setup](README.md#finish-a-review-while-astro-is-stopped). Keep the original `first-job-links/state/` on restart. Never prepare it twice.
