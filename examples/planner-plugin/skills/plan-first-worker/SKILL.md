---
name: plan-first-worker
description: Choose where a slow export or calculation can finish after its request ends, or check a worker count against a deadline. Use when the developer asks for placement advice before choosing infrastructure. Uses local Worker Planner tools and starts no jobs.
---

# Plan a first worker

Find out whether the developer is planning a new job. If a save or a run may already have happened, stop here. Have them check the original request under the same account, on the same storage, with the original ID and approved input. Keep those details out of chat. Don't use another POST or a new trial to check.

For a new job, use only facts the developer can share with their model provider. Leave out names, IDs, samples, code and paths. Use the existing approved local planner connection. If the tools aren't available, explain what's missing and stop before setup. Never run a returned command as part of planning.

## Where can a report finish?

Start with the constraint that matters. Must the result survive a closed tab? Does an existing queue already deliver on time? If it does, keep it. If the developer wants to check the queue, see the timing exercise below.

For a placement decision, ask for any missing facts before calling `choose_worker_placement`. A single question can cover several related facts.

- `mayRunInRequest` is true only if a large case finishes comfortably within the request budget and may stop with the request.
- `existingQueueMeetsDeadline` covers waiting plus execution. Use false when there's no queue.
- `mayRunInBrowser` requires browser-compatible code and data safe for the user, and permission to stop with the tab.
- `sharedPrivateDisk` means both processes can write to one private directory on the same machine's persistent disk. A serverless function's scratch disk doesn't count.
- `calculation` is `standalone_typescript` only for self-contained TypeScript with JSON in and out, no side effects, files, network or native dependencies. Use `other` for Python and live database queries.
- `jobSize` is `small` for at most 256 KiB including request wrappers, at most 64 KiB out, and comfortably under an hour per attempt. Use `large` if it exceeds a limit or `unknown` if unmeasured.
- `data` is `non_sensitive`, `sensitive` or `unknown`. Ask for a label only.

For a developer who wants a concrete trial of an existing calculation, add `exampleFor` only if the tool schema offers the matching example. Use `python_function` for Python or `typescript_function` for standalone TypeScript. Examples require measured small, non-sensitive work. Python also needs shared local disk.

Report `path`, the reason and one next check. If an example is present, put its recovery instructions before any setup. If it is absent, keep the original facts and explain the decision. A hosted comparison still needs a local baseline, current limits and separate approval before uploading anything.

## Can a queue meet the deadline?

For a synthetic example, ask `compare_worker_counts` for `{"source":"example","deadlineMs":60000,"maxWorkers":4}`. For the developer's own queue, use only approved relative arrival and run times in milliseconds, up to 128 jobs, and their stated deadline and worker bound. Use `source: timings` and a `jobs` array of `arrivalMs` and `runMs` pairs.

Report `firstOnTimeSlots` and the worst wait at that count. If no count meets the deadline, check `lateEvenWithoutWaiting` before suggesting more capacity. The replay assumes identical workers and FIFO order. Startup, retries and contention can change the result.
