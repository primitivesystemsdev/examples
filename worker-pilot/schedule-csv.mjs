// Only pass the validated integer rows and schedule from the same replay.
export function scheduleCsv(rows, schedule, deadlineMs) {
  const lines = ["row,slot,arrivalMs,startMs,finishMs,dueMs,waitMs,runMs,totalMs,lateMs,outcome"];
  for (const [i, job] of schedule.entries()) {
    const [arrivalMs, runMs] = rows[i];
    const dueMs = arrivalMs + deadlineMs;
    const lateMs = Math.max(0, job.finishMs - dueMs);
    const outcome = runMs > deadlineMs ? "run_too_long" : lateMs ? "queue_delay" : "on_time";
    lines.push([i + 1, job.slot + 1, arrivalMs, job.startMs, job.finishMs, dueMs,
      job.waitMs, runMs, job.totalMs, lateMs, outcome].join(","));
  }
  return lines.join("\n") + "\n";
}
