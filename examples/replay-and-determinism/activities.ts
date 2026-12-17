export async function createQuote(id: string): Promise<string> {
  console.log(`createQuote ${id}`);
  return `quote-${id}`;
}

export async function remindCustomer(id: string, quote: string): Promise<void> {
  console.log(`remindCustomer ${id} ${quote}`);
}

export async function notifyShop(id: string): Promise<void> {
  console.log(`notifyShop ${id}`);
}
