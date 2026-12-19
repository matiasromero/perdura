const supplier = `http://localhost:${process.env.SUPPLIER_PORT ?? 9400}`;

export async function findPrice(device: string): Promise<number> {
  const response = await fetch(`${supplier}/price/${device}`, {
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`supplier answered ${response.status}`);
  return Number(await response.text());
}
