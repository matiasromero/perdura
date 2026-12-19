export async function findPrice(id: string): Promise<number> {
  console.log(`findPrice ${id}: 85`);
  return 85;
}

export async function textCustomer(id: string, text: string): Promise<void> {
  console.log(`textCustomer ${id}: ${text}`);
}

export async function orderPart(id: string): Promise<void> {
  console.log(`orderPart ${id}`);
}

export async function repairDevice(id: string): Promise<void> {
  console.log(`repairDevice ${id}`);
}

export async function chargeCard(id: string, amount: number): Promise<void> {
  console.log(`chargeCard ${id}: ${amount} USD`);
}
