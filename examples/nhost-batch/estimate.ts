type Input = {
  batchSize: number
  samplesMs: number[]
  trials: number
  deadlineMs: number
  seed: number
}

// Synthetic batch import. Use identical task durations for both schedules.
export function estimate(input: Input) {
  const positive = (n: number, limit: number) => Number.isSafeInteger(n) && n > 0 && n <= limit
  if (!input || Object.keys(input).sort().join() !== "batchSize,deadlineMs,samplesMs,seed,trials" ||
      !positive(input.batchSize, 10_000) || !positive(input.trials, 50_000) ||
      !positive(input.seed, 0xffffffff) || !positive(input.deadlineMs, 600_000_000) ||
      !Array.isArray(input.samplesMs) || !positive(input.samplesMs.length, 1024) ||
      !Array.from(input.samplesMs).every(ms => positive(ms, 60_000))) {
    throw new Error("Use a bounded batch, positive durations and a fixed seed.")
  }
  const { batchSize, samplesMs, trials, deadlineMs } = input
  const two = new Uint32Array(trials)
  const four = new Uint32Array(trials)
  let state = input.seed
  function assign(lanes: number[], ms: number) {
    let first = 0
    for (let k = 1; k < lanes.length; k++) if (lanes[k] < lanes[first]) first = k
    lanes[first] += ms
  }
  for (let t = 0; t < trials; t++) {
    const a = [0, 0]
    const b = [0, 0, 0, 0]
    for (let i = 0; i < batchSize; i++) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      const ms = samplesMs[Math.floor(state * samplesMs.length / 4294967296)]
      assign(a, ms)
      assign(b, ms)
    }
    two[t] = Math.max(...a)
    four[t] = Math.max(...b)
  }
  function summarize(values: Uint32Array) {
    values.sort()
    return { p95Ms: values[Math.ceil(trials * 0.95) - 1], late: values.filter(ms => ms > deadlineMs).length }
  }
  return { batchSize, trials, deadlineMs, twoSlots: summarize(two), fourSlots: summarize(four) }
}
