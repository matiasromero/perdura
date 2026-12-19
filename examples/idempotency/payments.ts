import { createServer } from 'node:http';

type Charge = { id: string; amount: number; key?: string };

const charges: Charge[] = [];
const port = Number(process.env.PAYMENTS_PORT ?? 4242);
// Where the first charge request loses its connection: "before" or "after".
let cut = process.env.CUT;

createServer(async (request, response) => {
  if (request.method === 'GET') return response.end(JSON.stringify(charges));

  // Simulated failure: the request never arrives.
  if (cut === 'before') {
    cut = undefined;
    return request.socket.destroy();
  }
  let body = '';
  for await (const chunk of request) body += chunk;
  const key = request.headers['idempotency-key']?.toString();
  let charge = charges.find((charge) => key && charge.key === key);
  if (!charge) {
    const { amount } = JSON.parse(body);
    charge = { id: `charge-${charges.length + 1}`, amount, key };
    charges.push(charge);
  }
  // Simulated failure: the card is charged, and the answer never leaves.
  if (cut === 'after') {
    cut = undefined;
    return request.socket.destroy();
  }
  response.end(JSON.stringify(charge));
}).listen(port, () => console.log(`Payments on http://localhost:${port}`));
