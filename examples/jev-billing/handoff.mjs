import { readFile } from 'node:fs/promises';

// Read only the offline CLI demo. The app owns the ticket, invoice and allowed operation.
const { mode, recipe, result } = JSON.parse(await readFile('decision.json', 'utf8'));
if (mode !== 'demo' || recipe !== 'route') throw new Error('Expected the route demo');

if (result?.status !== 'ready' || result.route !== 'billing') {
  console.log('No billing check. Keep the ticket for review or its assigned team.');
} else if (process.argv.length === 2) {
  console.log('Ready for billing. Review invoice.json and check.mts before saving.');
} else {
  if (process.argv.length !== 3 || process.argv[2] !== '--save') throw new Error('Expected --save');
  const { requestJobChecked } = await import('./first-job/client.mjs');
  const reply = await requestJobChecked('ticket-1', await readFile('invoice.json'));
  if (!reply.ok) {
    throw new Error(`Save ${reply.outcome}. Check the original ticket before doing anything else.`);
  }
  console.log(reply.receipt);
}
