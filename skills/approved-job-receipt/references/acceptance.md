# Acceptance checks

## Start in a clean folder

For a **new synthetic trial only**, use Bash or Zsh, Node 24.20+ on the 24.x line and npm. The skill archive has no executable files. With permission, open the root of [this examples source archive](https://github.com/primitivesystemsdev/examples/archive/5b8f932d59ef3b677dc0ce80eba417338d32afb4.zip) after extracting it, or the same reviewed checkout. Review [the files being copied](https://github.com/primitivesystemsdev/examples/tree/5b8f932d59ef3b677dc0ce80eba417338d32afb4/examples/ai-sdk-chat) and root license. Leave the checkout untouched. Stop on any setup error.

```sh
src=$(pwd -P) &&
app=$(mktemp -d "$HOME/inventory-check.XXXXXXXX") &&
cd "$app" && pwd &&
printf '%s\n' '{"name":"inventory-check","private":true,"type":"module"}' > package.json
```

Keep the printed path private for recovery. In this new folder install the example's direct dependencies. Keep the generated lockfile. The example itself ships without a lockfile.

```sh
npm install --workspaces=false --ignore-scripts --no-audit --no-fund --save-exact \
  ai@7.1.18 @ai-sdk/react@4.0.214 react@19.3.1 react-dom@19.3.1 zod@4.6.7
```

Stay in the same shell and run the copy step below.

## Use the files in your app

In an existing TypeScript React app on Node 24.20+ (24.x), skip the clean folder. From the app package set `src` to the absolute path of the [reviewed examples root](https://github.com/primitivesystemsdev/examples/tree/5b8f932d59ef3b677dc0ce80eba417338d32afb4). Use Bash or Zsh. Check compatibility with the versions above, TypeScript 5.9.3, React types 19.3.4 and Node types 24.19.5. Use the app's package manager to add missing dependencies with permission. Store the app's private database outside the source and public directories. Reserve `demo.mjs` commands and `chat-demo.sqlite` for the synthetic trial.

For either setup, use a new `inventory-chat/` and check the eight files before running code. The digest covers the sorted files' SHA-256 hex strings in order.

```sh
mkdir -m 700 inventory-chat &&
cp "$src/LICENSE" "$src"/examples/ai-sdk-chat/{.gitignore,README.md,InventoryApproval.tsx,approval.ts,inventory.ts,demo.mjs,check.mjs} inventory-chat/ &&
node -e '
  const { hash } = require("node:crypto")
  const { readdirSync, readFileSync } = require("node:fs")
  const files = readdirSync("inventory-chat").sort()
  const hashes = files.map(f => hash("sha256", readFileSync("inventory-chat/" + f)))
  require("node:assert/strict").equal(hash("sha256", hashes.join("")),
    "9961722b42a0f1f9c1eff7cb9cc6174f7909b58d9ad577395bc85b63c29e9d16")
' &&
node --test inventory-chat/check.mjs
```

The seven tests use temporary databases. The recovery test drops the reply after commit. Clearing the Chat error and calling `sendMessage()` again must leave the POST count at one. The other tests cover approval, denial, changed input, isolation, concurrent proposals and worker selection. A failed copy or check needs inspection. Keep the directory guard on retry.

For the clean trial continue at [Run one local forecast](../SKILL.md#run-one-local-forecast). In an app, import `setup` and `inventoryChat` from `inventory-chat/inventory.ts` on the server and `InventoryApproval` from `inventory-chat/InventoryApproval.tsx` for the panel. [Connect your app](../SKILL.md#connect-an-existing-app). In a test app, interrupt the decision stream. After a rerender, **Check saved request** must still reload the same action by GET without another POST. Expect `queued` after approval and `done` after pickup. A different owner must see nothing. Check that a fresh proposal can be declined and ordinary chat messages never approve it.

## Check the saved result

After the **clean trial** finishes, run this from its original folder. Compare the printed message ID to the proposal. It opens the file read-only and checks one result under the demo's exact owner, chat and action.

```sh
node --input-type=module <<'JS'
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
const db = new DatabaseSync("inventory-chat/chat-demo.sqlite", { readOnly: true })
const rows = db.prepare("SELECT id, state, result FROM inventory_requests WHERE owner=? AND chat=? AND action=?")
  .all("demo-user", "warehouse", "month-one")
db.close()
assert.equal(rows.length, 1)
assert.equal(rows[0].state, "done")
assert.deepEqual(JSON.parse(rows[0].result), {
  trials: 100000, stockouts: 49415, totalShortfall: 1319085
})
console.log("Saved result for", rows[0].id)
JS
```

A second `node inventory-chat/demo.mjs work` in this trial should print `No work saved` and the same completed message. To test denial, use a separate new trial, run `node inventory-chat/demo.mjs deny` after `ask` and verify `read` returns `output-denied`. The CLI routes the SDK request and response stream in memory. It does not mount the React panel or test an app's authentication.

## Check a separate queue or hosted provider

Add these to the app's tests with synthetic data and a fake queue or provider.

- Save a yes and stop before submission. Reopen the app. Verify zero sends, then have two continuations race for the same request. Expect one send.
- Open a continuation before registering the approval. After registration, try that continuation without the approval ID, then with a different ID. Expect zero sends.
- Deny the request, then replay the same approval ID. Nothing starts.
- Change the input or owner. Nothing starts and the other owner sees no data.
- Repeat the client action and approve twice concurrently. Expect one job and one submission. The second caller may see an unknown outcome until the receipt is saved.
- Switch project or environment. Access fails. Change the version or cost before approval. Require a fresh decision. For a mismatched receipt version, retain the run ID and withhold output.
- Try submitting inside a transaction the caller can roll back. Expect no network call before the claim commits.
- Simulate an explicit rejection. Show the refusal. If an earlier attempt lost its reply, keep the outcome unknown even if a later attempt was rejected.
- Drop a remote submission reply and replay the approval continuation. Expect an unknown outcome and one POST total, including SDK retries.
- Kill your own worker, expire its lease, then restart. The same job continues and the old attempt cannot save.
- Fail or time out every attempt. The owner sees a final state and attempts stop.
- Close the chat and restart the app. Read the result without a model call or new submission. Retry a failed lookup. Withhold mismatched runs and missing or malformed results.

## Optional example check

With permission to download dependencies and run local code, open `ai-sdk-worker/` in the [reviewed checkout](https://github.com/primitivesystemsdev/examples/tree/3d57975dd4b72f6430b445cda3bc326e1e162a0c/ai-sdk-worker). Use Node 24.20+ on the 24.x line. The skill archive alone contains no runnable demo.

```sh
npm ci --ignore-scripts &&
npm run check &&
npm test &&
node decision-demo.ts
```

Expect all commands to exit 0. The app saves the proposal in one process and the decision in a second. The third sends the request and loses the reply. The fourth reopens the same chat. Expect `submission_unknown` and one POST across all four processes.

The model, decision and provider replies are scripted. The demo removes its temporary files. It checks neither your app's sign-in nor a real provider's billing or deduplication.
