export function report(times: number[]) {
  return { over200ms: times.filter(ms => ms > 200).length };
}
