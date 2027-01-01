import { mkdir, readFile, writeFile } from "node:fs/promises";
import { readJobResult, readJobStatusChecked } from "./first-job/client.mjs";

const input = await readFile(new URL("./event.json", import.meta.url));
const status = await readJobStatusChecked("workshop-1", input);
if (!status.ok) throw new Error(`Check the original request (${status.outcome}).`);
if (status.receipt.status !== "succeeded") throw new Error("Cards are still pending.");

const result = await readJobResult(status.receipt);
if (!result.ok) throw new Error("Could not verify the saved cards.");

const directory = new URL("./public/workshop-1/", import.meta.url);
await mkdir(directory, { recursive: true });
for (const shape of ["wide", "square"]) {
  const url = new URL(`${shape}.webp`, directory);
  const bytes = Buffer.from(result.value[shape], "base64");
  try {
    await writeFile(url, bytes, { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    if (!(await readFile(url)).equals(bytes)) {
      throw new Error(`Keeping the different file at ${url}`);
    }
  }
  console.log(`/workshop-1/${shape}.webp`);
}
