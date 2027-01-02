import { fileURLToPath } from 'node:url';
import { MCPAdapter } from '@langchain/mcp-adapters';
import { replay } from './burst.mjs';

const adapter = new MCPAdapter({
  servers: {
    planner: {
      transport: 'stdio',
      mode: 'legacy',
      cwd: fileURLToPath(new URL('.', import.meta.url)),
      command: process.execPath,
      args: [
        fileURLToPath(new URL('./node_modules/@primitivesystemsdev/first-worker/examples/first-worker.mjs', import.meta.url)),
        '--mcp',
      ],
    },
  },
});

try {
  const tools = await adapter.listTools();
  const compare = tools.find((tool) => tool.name === 'planner_compare_worker_counts');
  if (!compare) throw new Error('Missing compare_worker_counts');

  const rows = [];
  for (const deadlineMs of [95_000, 90_000, 89_999]) {
    rows.push(...await replay(compare, deadlineMs));
  }
  console.table(rows);
} finally {
  await adapter.close();
}
