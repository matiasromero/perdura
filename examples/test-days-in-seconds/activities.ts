import { log } from '@temporalio/activity';

export interface Quote {
  id: string;
  customer: string;
  price: number;
}

export async function createQuote(id: string): Promise<Quote> {
  return { id, customer: 'Ana', price: 120 };
}

export async function remindCustomer(quote: Quote): Promise<string> {
  const hello = quote.customer ? `${quote.customer}, your` : 'Your';
  const text = `${hello} quote of ${quote.price} USD expires in 2 days.`;
  log.info(text);
  return text;
}

export async function expireQuote(quote: Quote): Promise<void> {
  log.info(`Quote ${quote.id} expired.`);
}
