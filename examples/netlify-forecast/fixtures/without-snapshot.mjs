// Preload only in a single test invocation. Keep the real SDK's submission path.
import { registerHooks } from "node:module";
import { Jobs as Client } from "@primitivesystemsdev/sdk";

export class Jobs extends Client {
  constructor(options) {
    super(options);
    delete this.runs.snapshot;
  }
}

const handler = new URL("../forecast.mjs", import.meta.url).href;
registerHooks({
  resolve(name, context, next) {
    if (context.parentURL === handler && name === "@primitivesystemsdev/sdk") {
      return { url: import.meta.url, shortCircuit: true };
    }
    return next(name, context);
  },
});
