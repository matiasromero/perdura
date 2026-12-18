import { sleep } from '@temporalio/activity';

export async function createQuote(id: string): Promise<number> {
  // The supplier takes 30 seconds to give a price.
  await sleep('30 seconds');
  return 120;
}

export async function orderPart(id: string): Promise<string> {
  return `part for repair ${id}`;
}
