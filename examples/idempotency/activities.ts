const url = `http://localhost:${process.env.PAYMENTS_PORT ?? 4242}/charges`;

type Charge = { id: string };

export async function chargeCard(repair: string) {
  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify({ repair, amount: 85 }),
  });
  const charge: Charge = await response.json();
  return charge.id;
}
