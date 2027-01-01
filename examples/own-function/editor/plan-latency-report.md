---
name: plan-latency-report
description: Decide whether this workspace's synthetic p95 latency report should use an existing queue or a separate local worker. Help recover report-demo after a lost save reply.
---

# Plan the latency report

Use this only for the synthetic report in this workspace. Leave task execution to the developer. Don't read application data, run commands, change settings or install anything.

## If a save might have happened

Skip planning, setup and saving. Ask the developer to reopen the original folder with the same queue and unchanged `report-input.json`. If the queue is missing or uncertain, keep the files together and stop before opening it. Otherwise choose **Tasks: Run Task** → `primitive-report-confirm` to check `report-demo`. Use the status below.

## Before a new trial

Assume the full report takes 90 seconds, the request times out in 10 seconds and the report must finish after the tab closes. Both processes can write the same private, persistent local disk. The 20 sample latencies measure individual requests. The example does not simulate the full runtime.

With the developer's approval, use only the already connected Worker Planner tool `choose_worker_placement`. Compare these two cases. If it isn't available or either call fails, say so and stop.

### A queue already meets the deadline

```json
{"existingQueueMeetsDeadline":true,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"unknown","data":"non_sensitive"}
```

### No queue yet

```json
{"existingQueueMeetsDeadline":false,"mayRunInRequest":false,"mayRunInBrowser":false,"sharedPrivateDisk":true,"calculation":"standalone_typescript","jobSize":"unknown","data":"non_sensitive"}
```

Explain the two recommendations and why they differ. If a queue fits, keep it and stop. Only offer the following trial for a new local worker when the planner recommends it and the developer wants to try it.

## Use the manual tasks

If `first-job-report/` already exists, stop before setup. Otherwise choose **Tasks: Run Task** → `primitive-report-setup` once. Review the generated files and the report function before `primitive-report-preview`, which runs local code. Record the preview. Choose `primitive-report-save` once, reopen the same folder, then use the confirmation step above.

- `pending` and no other worker running → `primitive-report-run-saved`, then confirm again.
- `succeeded` → `primitive-report-read-saved`. Compare the result with the preview.
- `conflict` can exit successfully. On conflict, error or any other status, stop. Never save again to recover.
