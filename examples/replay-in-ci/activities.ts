export async function createQuote(id: string): Promise<number> {
  console.log(`createQuote ${id}`);
  return 120;
}

export async function orderPart(id: string): Promise<void> {
  console.log(`orderPart ${id}`);
}

export async function chargeCard(id: string, amount: number): Promise<void> {
  console.log(`chargeCard ${id} ${amount} USD`);
}
