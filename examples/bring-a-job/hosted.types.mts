import { stagedRun, type Sample, type Target } from "./hosted.mjs";
// Type-check only. With TypeScript 5.9.3 and @types/node 24.19.5 installed, run
// tsc --noEmit --strict --module nodenext --target es2022 hosted.types.mts
function checkTypes(target: Target, sample: Sample) {
  const reader = stagedRun({ get: (_owner, _id) => null }, "shop", "batch-7", target);
  const writable = stagedRun({
    get: async (_owner, _id) => null,
    swap: async (_owner, _id, _before, _after) => true,
  }, "shop", "batch-7", target);
  const fromReader: ReturnType<typeof writable.prepare> = reader.recover(sample);
  const fromWriter: ReturnType<typeof writable.prepare> = writable.recover(sample);
  const outcome: ReturnType<typeof writable.check> = reader.check("fixture", sample.savedResult);
  const cost: ReturnType<typeof writable.checkUsage> = reader.checkUsage("fixture");
  // @ts-expect-error A reader cannot submit.
  reader.submit;
  // @ts-expect-error A reader cannot prepare a new request.
  reader.prepare;
  // @ts-expect-error The store must return saved text or null.
  stagedRun({ get: () => 0 }, "shop", "batch-7", target);
  // @ts-expect-error A bad swap signature is not a reader.
  stagedRun({ get: () => null, swap: () => 0 }, "shop", "batch-7", target);
  return { fromReader, fromWriter, outcome, cost };
}

void checkTypes;
