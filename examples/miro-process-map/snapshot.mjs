import { writeFile } from "node:fs/promises";
import { isItemId, limit } from "./audit.mjs";

export async function snapshot(board, start, finish) {
  if (!isItemId(start) || !isItemId(finish) || start === finish) {
    throw new Error("Choose two different item IDs.");
  }

  const arrows = [];
  let skipped = 0;
  for await (const connector of board.getAllConnectors()) {
    if (arrows.length + skipped >= limit) {
      throw new Error(`Choose a board with at most ${limit} connectors.`);
    }
    const { startItem, endItem, style, isSupported } = connector;
    if (
      isSupported === false ||
      !isItemId(startItem?.id) ||
      !isItemId(endItem?.id) ||
      style?.startStrokeCap !== "none" ||
      !["stealth", "rounded_stealth", "arrow"].includes(style.endStrokeCap)
    ) {
      skipped++;
      continue;
    }
    arrows.push([startItem.id, endItem.id]);
  }
  return { start, finish, arrows, skipped };
}

export async function saveDiagram(board, start, finish) {
  const graph = await snapshot(board, start, finish);
  await writeFile("diagram.json", JSON.stringify(graph), {
    flag: "wx",
    mode: 0o600,
  });
}

// Run this file directly for an offline sample. Importing it reads no board.
if (import.meta.main) {
  const arrow = (from, to) => ({
    startItem: { id: from },
    endItem: { id: to },
    style: { startStrokeCap: "none", endStrokeCap: "stealth" },
  });
  const board = {
    getAllConnectors: () => [
      arrow("100", "200"),
      arrow("200", "300"),
      arrow("200", "400"),
      arrow("300", "500"),
      arrow("400", "500"),
      { isSupported: false },
    ],
  };
  await saveDiagram(board, "100", "500");
  console.log("Saved the sample to diagram.json. Review it before use.");
}
