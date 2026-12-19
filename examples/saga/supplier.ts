import { createServer } from 'node:http';

type Reservation = { key: string; status: 'reserved' | 'released' };

const reservations: Reservation[] = [];
const port = Number(process.env.SUPPLIER_PORT ?? 4343);
const cut = process.env.CUT;

createServer((request, response) => {
  if (request.method === 'GET') {
    return response.end(JSON.stringify(reservations));
  }
  if (request.method === 'POST') {
    const key = String(request.headers['idempotency-key']);
    const found = reservations.find((r) => r.key === key);
    const reservation: Reservation = found ?? { key, status: 'reserved' };
    if (!found) reservations.push(reservation);
    console.log(`${key}: ${found ? 'already ' : ''}${reservation.status}`);
    // Simulated failure: the part is reserved, and the answer never leaves.
    if (cut === 'after') return request.socket.destroy();
    if (reservation.status === 'released') response.statusCode = 409;
    return response.end(JSON.stringify(reservation));
  }
  const key = String(request.url?.split('/').at(-1));
  const reservation = reservations.find((r) => r.key === key);
  if (!reservation) {
    // Remember the key: a reservation that arrives later is refused.
    reservations.push({ key, status: 'released' });
    console.log(`${key}: not found`);
    response.statusCode = 404;
    return response.end();
  }
  reservation.status = 'released';
  console.log(`${key}: released`);
  response.end(JSON.stringify(reservation));
}).listen(port, () => console.log(`Supplier on http://localhost:${port}`));
