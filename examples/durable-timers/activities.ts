export async function createQuote(id: string): Promise<string> {
  console.log(new Date().toISOString().slice(11, 19), 'createQuote', id);
  return `quote-${id}`;
}

export async function remindCustomer(quote: string) {
  console.log(new Date().toISOString().slice(11, 19), 'remindCustomer', quote);
}

export async function expireQuote(quote: string) {
  console.log(new Date().toISOString().slice(11, 19), 'expireQuote', quote);
}
