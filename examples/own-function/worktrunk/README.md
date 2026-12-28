# Test one TypeScript worker in an agent worktree

A coding agent changes a report in a second checkout. Can it still finish
a request after the caller exits? Give the agent a known input and answer.
Run the changed function in a disposable queue with `wt check-worker`.

**Already lost a reply?** Return to the original checkout and disk before
doing anything else. [Check the original request](../../../AGENTS.md#recover-a-request).
A copied database can say “pending” after the other copy has finished.
Pause both workers if you're unsure which queue is authoritative. Keep
the files for review. This test cannot recover a real request.

## Before copying a worktree

[Worktrunk can copy ignored files](https://worktrunk.dev/step/#wt-step-copy-ignored)
to speed up a new checkout. On v0.85.1, `wt step copy-ignored` copied our synthetic
`first-job/requests.sqlite` into the agent's worktree. Finishing the copy
left the original pending. The same copy step picked up a named worker's
`state/requests.sqlite`.

Review [wt.toml](wt.toml) before creating another worktree. It adds one
[manual alias](https://worktrunk.dev/config/#project-aliases) and excludes
ignored files under `first-job/` and `first-job-*/` **at the repository
root**. Reserve those names for generated workers. There is no automatic
hook. The exclusions do not remove earlier copies or protect other copy
tools, tracked data or jobs inside nested apps.

Keep real queues on separate private storage outside worktrees. If you
need to copy caches, select only a known safe cache directory. Preview the
actual paths from the configured destination. An ignored parent directory
can carry its contents with it. Do not proceed if any selected tree could
contain state or private data.

```sh
wt step copy-ignored --dry-run --config-set 'step.copy-ignored.include=["/build-cache/"]'
```

## Set up a test

Use [Worktrunk 0.85.1](https://github.com/max-sixty/worktrunk/releases/tag/v0.85.1)
with Node 24.24+ on 24.x or 26.15.1+ on 26.x and Bash or Zsh on macOS or
Linux. Use a private, trusted Git project. No model or account is needed.
Keep the examples checkout outside your project.

Start in an empty project root. Set `example` to the absolute path of
[the report example](../README.md). This copies a synthetic input and
TypeScript function and creates a local worker without executing the report.

```sh
example="/absolute/path/to/examples/own-function"
mkdir src &&
cp "$example/src/report.ts" src/ &&
cp "$example/sample.json" . &&
node "$example/../first-worker.mjs" --init --from './src/report.ts#buildReport'
```

For an existing app, set `example` as above and use your own synthetic
`sample.json` at the root. Choose a pure function in one `.ts`, `.mts` or
`.mjs` file with simple path names and no imports. If you have no
`first-job/` yet, run only the last line with your file and export name.
Otherwise keep your worker and its queue intact. The test uses the export
from `first-job/job.json`. Tested with
[First Worker 0.54.0](https://www.npmjs.com/package/@primitivesystemsdev/first-worker/v/0.54.0).

Review [check-worker.mjs](check-worker.mjs) and [expected.json](expected.json).
With permission, copy the test. Stop if a command fails. For your own
sample, replace the expected answer with an independently checked one.

```sh
mkdir worktrunk &&
cp "$example/worktrunk/check-worker.mjs" "$example/worktrunk/expected.json" worktrunk/
```

Merge [wt.toml](wt.toml) into `.config/wt.toml` in the project root.
Preserve existing entries and stop on any conflict. If the project has
no `.config/`, you can use this block instead.

```sh
mkdir .config && cp "$example/worktrunk/wt.toml" .config/
```

Review and commit the code, fixtures and config you want in the agent
branch. Keep SQLite files, sidecars and private inputs out of Git.
Check the configuration in each worktree before using copy commands.

## Turn a feature request into a check

For the sample, give your agent this task.

> Report the nearest-rank 95th percentile and count only requests strictly
> over the budget. Verify the fixture before editing. Keep the existing
> expected answer. Show the diff and the worker preview. Wait for permission
> before running the calculation.

For the 20 durations, the 19th sorted value is 260 ms. Two requests
exceed 200 ms. The one exactly at 200 does not count.

Run `wt config alias dry-run check-worker` first. Check that it shows
`node worktrunk/check-worker.mjs`. Worktrunk can remember approval of a
command template across worktrees. Review the script and worker files
even if the prompt doesn't appear.

```sh
wt check-worker
```

This preview reads the files and prints a second command. It doesn't
import your report or open a queue.

After reviewing the function and fixtures, run that command with the
printed code. The code detects changed files, Node versions and checkouts.
Anyone can compute it. The user still decides whether to run the test.

The check copies only the selected source and worker code to a private
temporary directory. It binds the current source as an ES module, saves
one synthetic request, discards the receipt and finds it again in another
process. It runs that ID, compares the saved JSON with the expected answer
and checks for one completed job. Each child gets up to 15 seconds. Use
only trusted code and small fixtures up to 256 KiB per file.

Expect `Passed` and removal of the temporary queue. On a mismatch, inspect
the implementation and the expected answer before trying again. Passing
checks the candidate calculation. It leaves the original worker's pinned
revision alone. For a changed function, [create a separate revision](../../../docs/first-worker.md#run-an-edited-or-second-function)
before saving any real work.
