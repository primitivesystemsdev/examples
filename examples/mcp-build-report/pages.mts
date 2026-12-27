import { paginate } from 'mcp:helpers';

const page = await paginate(async (cursor?: string) =>
  cursor === undefined
    ? { items: [120, 260], nextCursor: 'second' }
    : { items: [180, 720], nextCursor: undefined },
  { maxPages: 2, maxItems: 4 },
);
console.log(JSON.stringify(page));
