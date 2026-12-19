const url = `http://localhost:${process.env.PAYMENTS_PORT ?? 4242}/charges`;

type Charge = { id: string };

export async function chargeCard(repair: string) {
  const key = `repair-${repair}-charge`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Idempotency-Key': key },
    body: JSON.stringify({ repair, amount: 85 }),
  });
  const charge: Charge = await response.json();
  return charge.id;
}
