// Keep this function independent of the API and of any changes to the board.
export function audit({ start, finish, arrows, skipped }) {
  if (!isItemId(start) || !isItemId(finish) || start === finish) {
    throw new Error("Choose two different item IDs.");
  }
  if (
    !Array.isArray(arrows) ||
    !Number.isInteger(skipped) ||
    skipped < 0 ||
    arrows.length + skipped > limit
  ) {
    throw new Error("Check the connector snapshot.");
  }

  const next = new Map();
  for (const arrow of arrows) {
    if (!Array.isArray(arrow) || arrow.length !== 2 || !arrow.every(isItemId)) {
      throw new Error("Expected a pair of item IDs.");
    }
    const [from, to] = arrow;
    if (!next.has(from)) next.set(from, []);
    next.get(from).push(to);
  }

  // A Set visits new discoveries in order and stops cycles.
  function connected(a, b) {
    const seen = new Set([start]);
    for (const item of seen) {
      for (const target of next.get(item) ?? []) {
        if (target === a || target === b) continue;
        if (target === finish) return true;
        seen.add(target);
      }
    }
    return false;
  }

  const counts = { arrows: arrows.length, skipped };
  if (!connected()) return { ...counts, connected: false };

  // A step with no outgoing arrows cannot lie inside a route.
  const steps = [...next.keys()].filter((id) => id !== start && id !== finish);
  const singles = steps.filter((id) => !connected(id));
  const remaining = steps.filter((id) => !singles.includes(id));
  const examples = [];
  let pairs = 0;
  for (let i = 0; i < remaining.length; i++) {
    for (let j = i + 1; j < remaining.length; j++) {
      if (!connected(remaining[i], remaining[j])) {
        pairs++;
        if (examples.length < 5) examples.push([remaining[i], remaining[j]]);
      }
    }
  }
  return { ...counts, connected: true, singles, pairs, examples };
}

export const limit = 512;
export function isItemId(id) {
  return typeof id === "string" && id.length > 0 && id.length <= 64;
}

if (import.meta.main) {
  const { readFile } = await import("node:fs/promises");
  const graph = JSON.parse(await readFile("diagram.json", "utf8"));
  console.log(JSON.stringify(audit(graph)));
}
