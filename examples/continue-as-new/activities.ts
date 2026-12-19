import { setTimeout } from 'node:timers/promises';

export async function textCustomer(owner: string): Promise<void> {
  console.log(`textCustomer: ${owner}`);
  // The text service takes 2 seconds to answer.
  await setTimeout(2000);
}
