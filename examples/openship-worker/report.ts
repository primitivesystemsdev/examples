type Batch = { arrivals: number[], durations: number[], deadlineMs: number }

// One queue, arrivals in order, one worker. Waiting ends when processing starts.
export function estimate({ arrivals, durations, deadlineMs }: Batch) {
  const ms = (n: number) => Number.isSafeInteger(n) && n >= 0 && n <= 86_400_000
  if (!Array.isArray(arrivals) || !Array.isArray(durations) || !ms(deadlineMs) ||
      arrivals.length !== durations.length || arrivals.length < 1 || arrivals.length > 10_000) {
    throw Error("Expected a deadline and paired arrivals and durations in milliseconds")
  }
  let free = 0, maxWaitMs = 0, late = 0
  for (let i = 0; i < arrivals.length; i++) {
    const at = arrivals[i], duration = durations[i]
    if (!ms(at) || !ms(duration) || duration < 1 || (i > 0 && at < arrivals[i - 1])) {
      throw Error("Expected ordered arrivals and positive processing times")
    }
    const start = Math.max(at, free)
    maxWaitMs = Math.max(maxWaitMs, start - at)
    free = start + duration
    if (free - at > deadlineMs) late++
  }
  return { jobs: arrivals.length, maxWaitMs, late, lastFinishMs: free }
}
