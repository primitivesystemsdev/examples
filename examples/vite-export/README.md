# Finish a CSV after closing a Vite React app

Save one November 2026 export, ignore the reply, close the app and let a separate Node process build 100,000 synthetic rows. The app and worker share a private disk. You only need the Vite app and First Worker. The Node handler runs without Expo.

**Already tried it?** Skip setup. Return to the original folder **above** `web/`. Keep it and the whole `first-export/` directory. [Check November](#check-november) before doing anything else. Never save again to find a missing receipt.

## Start fresh

Use Bash or Zsh on macOS or Linux with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [the button](App.jsx), [the local preview](preview.mjs), [the Node route](../../expo/src/app/report+api.js) and [the worker command](../../expo/finish-november.mjs). Ask before installing, creating files, saving or running work.

From the root of this examples checkout, create a private folder. Keep the printed path. Stop on any error. The command selects the JavaScript React template. If npm asks, check that it will run `create-vite@9.4.2`. Stay in this shell through setup.

```sh
source_dir=$(pwd -P) &&
trial=$(mktemp -d "$HOME/vite-export.XXXXXXXX") &&
cd "$trial" && pwd -P &&
npm create --ignore-scripts vite@9.4.2 web -- --template react --no-interactive
```

Only in this fresh copy, replace the template’s sample component. The server files stay out of `web/src`. The preview serves the build in `web/dist`. The example was checked with Vite 8.4.6, `@vitejs/plugin-react` 6.4.0 and React 19.3.1.

```sh
cp "$source_dir/examples/vite-export/App.jsx" web/src/App.jsx &&
cp "$source_dir/examples/vite-export/preview.mjs" web/ &&
cp "$source_dir/expo/src/app/report+api.js" report+api.mjs &&
cp "$source_dir/expo/finish-november.mjs" . &&
(cd web && npm install --ignore-scripts && npm run build) &&
npm exec --workspaces=false --ignore-scripts --package=@primitivesystemsdev/first-worker@0.58.1 -- primitive-first-worker --init
```

Stay above `web/`. Review `first-export/worker.mjs` and `first-export/save-csv.mjs`. Skip the CLI’s sample request. The app will save it.

## Check November

In the original parent folder, start the local preview if stopped.

```sh
NODE_ENV=development LOCAL_EXPORT=1 node web/preview.mjs
```

Open [the local app](http://127.0.0.1:4173/) and choose **Check November**. Loading the page makes no API request. Checking sends one GET.

- **No export**. Only on a confirmed first attempt, choose **Save once and ignore the reply**. Reload and check again. The button deliberately discards the POST reply.
- **Saved** means `november` is pending. Close the tab and stop the preview with Ctrl+C. If no worker is running and you approve the calculation, run `node finish-november.mjs` once in the same folder. Restart the preview and check again.
- **Ready** means the worker finished. Stop the preview and [copy the CSV](#copy-the-csv).
- **Unconfirmed or missing after a save?** Stop. Check the original path, worker and database. Leave `november-attempt` in place. It prevents another save if the process stopped before you got an answer.

## Copy the CSV

From the parent folder, save a new file outside the web app.

```sh
(cd first-export && node save-csv.mjs november 2026-11 november.csv)
```

If the file already exists or the reply went missing, check it read-only. Expect `verified` and 2,377,880 bytes.

```sh
(cd first-export && node save-csv.mjs --check november 2026-11 november.csv)
```

## Before using real data

This is a single-user development preview. Use a trusted machine. Anyone with local access can act as the demo user. Keep the queue, marker and CSV outside Git and public directories. A static Vite deployment has no Node route or persistent worker. For a real app, authenticate the caller, check current access on every operation, keep the owner, ID and input together and [choose a durable worker](../../docs/first-worker.md#where-will-the-worker-run).
