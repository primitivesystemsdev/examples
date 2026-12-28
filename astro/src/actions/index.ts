import { defineAction } from "astro:actions";
import { submit } from "../lib/report.mjs";

export const server = {
  review: defineAction({
    accept: "form",
    async handler(form, { session, locals }) {
      const checked = await submit(session, locals.jobs, form.get("review"));
      return { checked };
    },
  }),
};
