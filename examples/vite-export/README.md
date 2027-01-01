# Finish a CSV after closing a Vite React app

Save one November 2026 export, ignore the reply, close the app and let a separate Node process build 100,000 synthetic rows. The app and worker share a private disk. The local Node preview serves both the built React app and `/api/november`. You don’t need Expo or a second port.

**Already tried to save?** Skip setup. In the downloaded project, follow [Recover](https://github.com/primitivesystemsdev/vite-react-csv-worker/blob/b365efe9d2d672edf5cacea1abd17f45ff32b730/README.md#recover). For the setup below, [check November](#check-november) in the original parent folder. Keep the app, all Node helpers and the whole `first-export/` directory together. Never save again to find a missing receipt.

**New project?** [Download the Vite React ZIP](https://github.com/primitivesystemsdev/vite-react-csv-worker/archive/b365efe9d2d672edf5cacea1abd17f45ff32b730.zip) and extract it in a new private folder. Use macOS or Linux with local hard link support and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Open the folder containing `check.mjs`. Review the check before running it.

```sh
node check.mjs
```

Expect 100,000 rows and 2,377,880 verified bytes. The check needs no install and removes its temporary queue and CSV. To keep a report, follow [Try it in React](https://github.com/primitivesystemsdev/vite-react-csv-worker/blob/b365efe9d2d672edf5cacea1abd17f45ff32b730/README.md#try-it-in-react) there with npm 11. The ZIP includes the worker. Skip the setup below.

## Start fresh

Use Bash or Zsh on macOS or Linux with npm 11 and Node 24.24+ on 24.x or 26.15.1+ on 26.x. Review [the setup script](copy-server.sh), [the button](App.jsx), [the local preview](preview.mjs), [the Node route](../../expo/src/app/report+api.js), [the worker command](../../expo/finish-november.mjs) and their shared [server module](../../expo/server/november.mjs) and [expected values](../../expo/server/expected.mjs). Ask before installing, creating files, saving or running work.

Choose one setup. Run it from the examples checkout root or from a separate folder with just the seven files linked above at their original repository paths. Keep the printed parent path. Stay in the same shell and stop on any error.

**New app.** Use the React template. If npm asks, check that it will run `create-vite@9.4.2`.

```sh
source_dir=$(pwd -P) &&
trial=$(mktemp -d "$HOME/vite-export.XXXXXXXX") &&
cd "$trial" && pwd -P &&
app=web &&
npm create --ignore-scripts vite@9.4.2 "$app" -- --template react --no-interactive &&
cp "$source_dir/examples/vite-export/App.jsx" "$app/src/App.jsx"
```

**Existing app.** Start with a trusted copy of your Vite React app in a new private parent folder, without data or secrets. Use an ordinary child folder without symlinks. Replace the path and `frontend` below. Keep your own `src/App.jsx`. If a helper or queue already exists here, [check the original export](#check-november) before starting another.

```sh
source_dir=$(pwd -P) &&
cd '/absolute/path/to/private-parent' &&
app=frontend &&
(
  for file in "$app/src/NovemberExport.jsx" "$app/preview.mjs" november-server report+api.mjs finish-november.mjs first-export
  do
    if test -e "$file" || test -L "$file"; then
      printf 'Already here. Check %s before setup.\n' "$file" >&2
      exit 1
    fi
  done
) &&
cp "$source_dir/examples/vite-export/App.jsx" "$app/src/NovemberExport.jsx" &&
pwd -P
```

In your app’s `src/App.jsx`, add `import NovemberExport from './NovemberExport.jsx'` and render `<NovemberExport />` on the home page.

**Both paths.** Copy the helpers from the parent. The route, worker command and shared modules stay unchanged in `november-server/`, outside the React app. The `finish-november.mjs` beside it only starts that worker command. The copy stops before writing if a helper or queue already exists. Use a trusted copy with no symlinks and no other writers.

```sh
sh "${source_dir:?}/examples/vite-export/copy-server.sh" "${app:?}"
```

Then build the app and add the worker from the same folder. This reuses the app’s local Vite install if present. If the build fails before you create the worker, fix it and rerun only this block. If worker setup might have started, inspect the parent folder first. Check that the build script passes flags to `vite build` and that `dist/` in this copy can be replaced.

The local preview serves `dist/index.html` at `/` without loading your Vite config or dev proxies. Build for that root even if you normally publish under `/reports/`. The usual `vite preview` has no November endpoint. We tested both setups with Vite 8.4.5, `@vitejs/plugin-react` 6.4.0 and React 19.3.1.

```sh
(cd "${app:?}" &&
  { test -x node_modules/.bin/vite || npm install --ignore-scripts; } &&
  npm run build -- --base=/ --outDir=dist) &&
npm exec --workspaces=false --ignore-scripts --package=@primitivesystemsdev/first-worker@0.90.2 -- primitive-first-worker --init
```

Stay in the parent folder. Review `first-export/worker.mjs` and `first-export/save-csv.mjs`. Skip the CLI’s sample request. The app will save it.

## Check November

In the original parent folder, start the local preview if stopped. Replace `web` with your app’s folder name if you used an existing app.

```sh
NODE_ENV=development LOCAL_EXPORT=1 node web/preview.mjs
```

Open [the local app](http://127.0.0.1:4173/) and choose **Check November**. Loading the page makes no API request. Checking sends one GET to the current folder’s preview.

- **No export found here.** An earlier save may be in another folder. If you’re sure this is your first attempt, tick the box and choose **Save once and ignore the reply**. The demo drops the reply on purpose. On **No confirmed reply**, choose **Check November** again.
- **Saved** means `november` is pending. Close the tab and stop the preview with Ctrl+C. If no worker is running and you approve the calculation, run `node finish-november.mjs` once in the same folder. Restart the preview and check again.
- **Ready** means the worker finished. Stop the preview and [copy the CSV](#copy-the-csv).
- **A save may already exist** or **Could not confirm November.** Check again in the original preview. Older copies of `report+api.mjs` can return before the save finishes. If you still can’t confirm it, restart the preview in the original folder printed during setup and check again. Keep the whole `first-export/` directory together. If `first-export.sqlite` is missing, even one remaining `-wal`, `-shm`, `-journal` or `november-attempt` file blocks a new save.

After a save attempt or a receipt, the tab hides Save even in another folder. It keeps one yes/no flag in `sessionStorage`. A different tab or a reload with storage blocked can lose this reminder. Never delete files to bring back Save. After any attempt, continue only on **Saved** or **Ready** in the original folder.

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
