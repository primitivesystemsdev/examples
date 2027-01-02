// One fresh module per case. Empty env and captured output aren't a sandbox.
import { once } from "node:events";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual as same } from "node:util";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";

export async function replay(data, timeoutMs) {
  const started = performance.now();
  const thread = new Worker(new URL(import.meta.url), {
    workerData: data, env: {}, execArgv: [], stdout: true, stderr: true,
  });
  const timer = setTimeout(() => thread.terminate(), timeoutMs);
  let message, noisy = false;
  thread.stdout.on("data", () => { noisy = true; });
  thread.stderr.on("data", () => { noisy = true; });
  thread.on("message", value => {
    if (message !== undefined) noisy = true;
    message = value;
  });
  try {
    const [exit] = await once(thread, "exit");
    if (exit === 0 && !noisy && performance.now() - started < timeoutMs &&
        ["parser", "calculation", "inline", "different", "matched"].includes(message)) return message;
  } catch {
    // Never forward a job exception, filename or stack.
  } finally {
    clearTimeout(timer);
  }
  return "worker";
}

if (!isMainThread) {
  const { entry, name, timeoutSeconds, input, expected } = workerData;
  let status = "worker";
  try {
    const { default: job } = await import(pathToFileURL(entry).href);
    if (job.name !== name || job.timeoutSeconds !== timeoutSeconds || job.maxAttempts !== 1) throw Error();
    status = "parser";
    const parsed = job.input.parse(structuredClone(input));
    if (!same(parsed, input)) throw Error();
    status = "calculation";
    const result = await job.run(parsed);
    status = "inline";
    const text = JSON.stringify(result);
    if (result == null || result.artifactId || Buffer.byteLength(text) > 65536 ||
        !same(result, JSON.parse(text))) throw Error();
    status = same(result, expected) ? "matched" : "different";
  } catch {
    // Return only the phase where the job stopped.
  }
  parentPort.postMessage(status);
}
