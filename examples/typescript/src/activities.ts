export async function createQuote(repairId: string): Promise<string> {
  const quote = `quote-${repairId}`;
  console.log(`createQuote: ${quote}`);
  return quote;
}

export async function remindCustomer(repairId: string, quote: string): Promise<void> {
  console.log(`remindCustomer: ${repairId}, ${quote}`);
}
