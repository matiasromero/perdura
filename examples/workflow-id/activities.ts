export async function createQuote(device: string): Promise<string> {
  console.log(`Quote sent to the customer for device ${device}`);
  return `quote-${device}`;
}

export async function remindCustomer(device: string): Promise<void> {
  console.log(`Reminder sent for device ${device}`);
}
