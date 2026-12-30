// Local fixture only. Do not mount this synthetic approval in an app.
import { readFileSync } from "node:fs";
import { forecastTask } from "./task.mts";

const endpoint = "https://forecast.invalid";
const id = "forecast-1";
const input = Buffer.from('{ "seed": 2026, "stock": 350, "trials": 10000 }\n');
const handler = forecastTask(async () => ({
  viewer: "shop-a", owner: "shop-a", taskId: id, contextId: "restock-1", key: "route-demo-1", input,
}));
const headers = { "A2A-Version": "1.0" };

async function readWithSdk() {
  const { AgentCard, Task } = await import("@a2a-js/sdk");
  const { RestTransportFactory } = await import("@a2a-js/sdk/client");
  // Supply the interface locally. No discovery request, listening port or live agent.
  const card = AgentCard.fromJSON({
    name: "Local stock forecast", description: "Read one forecast", version: "1",
    supportedInterfaces: [{ url: endpoint, protocolBinding: "HTTP+JSON", protocolVersion: "1.0" }],
  });
  const factory = new RestTransportFactory({
    fetchImpl: (url, init) => handler(new Request(url, init)),
  });
  const transport = await factory.create(endpoint, card);
  const task = await transport.getTask({ id, historyLength: 0 }, { serviceParameters: headers });
  return Task.toJSON(task);
}

async function read() {
  if (!readFileSync(new URL("./forecast-worker/sample.json", import.meta.url)).equals(input)) {
    throw new Error("Sample changed");
  }
  if (process.argv.length === 3 && process.argv[2] === "--sdk") return readWithSdk();
  if (process.argv.length !== 2) throw new Error("Unexpected arguments");
  const response = await handler(new Request(endpoint + "/tasks/" + id, { headers }));
  if (!response.ok) throw new Error("Task unavailable");
  return response.json();
}

try {
  console.log(JSON.stringify(await read()));
} catch {
  console.error("Cannot read this task. Check the original forecast-worker, input and client setup. Do not save again.");
  process.exitCode = 1;
}
