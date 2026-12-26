// The synthetic dataset is frozen. A real report needs an authorized snapshot.
export function exportPosts({ month, order }) {
  const rows = Array.from({ length: 1001 }, (_, index) => {
    const id = order === "ASC" ? index + 1 : 1001 - index;
    return `${id},Post ${id},${month}`;
  });
  return ["id,title,month", ...rows].join("\r\n");
}
