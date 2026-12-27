// From the original invoice-worker directory. One tick, one selected ID.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { schedule } from 'node-cron';

const [id, ...extra] = process.argv.slice(2);
if (!['october', 'november'].includes(id) || extra.length) {
  console.error('Pass october or november for this demo.');
  process.exit(1);
}

process.exitCode = 1;
schedule('* * * * * *', async () => {
  try {
    const { stdout } = await promisify(execFile)(process.execPath, [
      'first-job/worker.mjs', 'work-checked', id, '--input-file', id + '.input.json'
    ], { timeout: 5000 });
    const receipt = JSON.parse(stdout);
    if (receipt.id !== id || receipt.status !== 'succeeded') throw new Error();
  } catch {
    throw new Error('Pickup unconfirmed. Check the original ID and input with confirm.');
  }
  console.log('Saved result confirmed for ' + id);
  process.exitCode = 0;
}, { maxExecutions: 1, noOverlap: true });
