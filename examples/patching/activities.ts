export async function createQuote(id: string): Promise<number> {
  console.log(`createQuote ${id}`);
  return 120;
}

export async function inspectSafety(id: string): Promise<void> {
  console.log(`inspectSafety ${id}`);
}

export async function repairDevice(id: string): Promise<void> {
  console.log(`repairDevice ${id}`);
}

export async function chargeCard(id: string, amount: number): Promise<void> {
  console.log(`chargeCard ${id} ${amount} USD`);
}
