// Read-only check for one trusted delivery ID and its original body on stdin.
// Prints one status. Never prints the ID, body, report or error details.
const maxBytes = 262144;
const safeId = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const exitCodes = { pending: 0, succeeded: 0, unknown: 1, invalid: 2, conflict: 3 };

async function readBody() {
  if (process.stdin.isTTY) throw Error('Expected piped input');
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > maxBytes) throw Error('Input too large');
    chunks.push(chunk);
  }
  if (!size) throw Error('Empty input');
  return Buffer.concat(chunks);
}

async function inspect(args) {
  if (args.length !== 1 || !safeId.test(args[0])) return 'invalid';
  let receiver;
  try {
    receiver = await import('./receiver.mjs');
  } catch {
    return 'unknown';
  }
  let body;
  try {
    body = await readBody();
  } catch {
    return 'invalid';
  }
  try {
    const { status } = await receiver.check(args[0], body);
    return ['pending', 'succeeded', 'conflict'].includes(status) ? status : 'unknown';
  } catch {
    // A failed lookup can't tell us whether a valid delivery was saved.
    try {
      receiver.paidInput(body);
      return 'unknown';
    } catch {
      return 'invalid';
    }
  }
}

const status = await inspect(process.argv.slice(2));
console.log(JSON.stringify({ status }));
process.exitCode = exitCodes[status];
