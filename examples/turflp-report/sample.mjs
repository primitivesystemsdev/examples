import { writeFileSync } from "node:fs";

// Each respondent chose a favorite. Some also liked product 0.
export function makeSample() {
  const counts = [30, 29, 28, 27, 26, 25, 24, 23, 22, 21, 20, 18, 17, 16, 15, 14, 13, 12, 11, 10];
  const reach = counts.flatMap((count, favorite) =>
    Array.from({ length: count }, (_, person) => {
      const row = Array(counts.length).fill(0);
      row[favorite] = 1;
      if ((favorite === 1 && person < 10) || (favorite === 2 && person === 0)) row[0] = 1;
      return row;
    }),
  );
  return { reach, size: 3 };
}

if (import.meta.main) {
  writeFileSync("sample.json", JSON.stringify(makeSample()) + "\n", { flag: "wx", mode: 0o600 });
}
