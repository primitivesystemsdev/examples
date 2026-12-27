// One fixed, server-validated snapshot. Use the same demand model as jobs/inventory.ts.
import { parentPort, workerData } from 'node:worker_threads'

const { stock, trials, seed } = workerData
let state = seed
let stockouts = 0
let totalShortfall = 0
for (let month = 0; month < trials; month++) {
  let demand = 0
  for (let day = 0; day < 30; day++) {
    state = (state * 48271) % 2147483647
    demand += Math.floor((state * 21) / 2147483647)
  }
  if (demand > stock) {
    stockouts++
    totalShortfall += demand - stock
  }
}
parentPort.postMessage({ trials, stockouts, totalShortfall })
