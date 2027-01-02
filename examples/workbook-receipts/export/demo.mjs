import { hash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createOrdersHandler } from "./handler.mjs";

const action = process.argv[2];
if (!["save", "read", "download"].includes(action) || process.argv.length !== 3) {
  throw new Error("Choose save, read or download.");
}

// A synthetic session and one pre-approved export. Never mount this fixture.
const origin = "https://shop.invalid";
const handle = createOrdersHandler({
  origin,
  signedInCustomer: () => "north",
  approvedSnapshot: () => ({
    customer: "north",
    revision: "nov-1",
    input: readFileSync(new URL("./orders.json", import.meta.url)),
    sha256: "75a971a61df5ecc7c1a423d4603bf9e92d52c0347ee529235ed15f10a7f9ee18",
  }),
});

const response = await handle(new Request(origin + "/exports/nov-1/orders.xlsx", {
  method: action === "save" ? "POST" : "GET",
  headers: { origin },
}));
if (response.status === 200 && action !== "save") {
  const bytes = Buffer.from(await response.arrayBuffer());
  console.log(200, bytes.length, hash("sha256", bytes));
  if (action === "download") {
    writeFileSync("orders.xlsx", bytes, { flag: "wx", mode: 0o600 });
  }
} else {
  console.log(response.status, (await response.json()).status);
  if (!response.ok || action === "download") process.exitCode = 1;
}
