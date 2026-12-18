import { createServer } from 'node:http';
import { setTimeout as wait } from 'node:timers/promises';

const port = Number(process.env.SUPPLIER_PORT ?? 9400);
const limit = Number(process.argv[2] ?? Infinity);
let busy = 0;
let given = 0;
let rejected = 0;
let quiet: NodeJS.Timeout | undefined;

const report = () => {
  console.log(`${given} prices given, ${rejected} requests rejected`);
  given = 0;
  rejected = 0;
};

createServer(async (_, response) => {
  clearTimeout(quiet);
  if (busy >= limit) {
    // Over its limit, the supplier rejects the request at once.
    rejected++;
    response.writeHead(429).end();
  } else {
    busy++;
    await wait(2000);
    busy--;
    given++;
    response.end('120');
  }
  clearTimeout(quiet);
  if (busy === 0) quiet = setTimeout(report, 1000);
}).listen(port);
console.log(`Supplier on port ${port}, limit: ${process.argv[2] ?? 'none'}`);
