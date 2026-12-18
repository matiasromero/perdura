import { setTimeout } from 'node:timers/promises';

let running = 0;

export async function orderPart(repair: string): Promise<void> {
  running++;
  console.log(`orderPart ${repair}, ${running} at the supplier`);
  await setTimeout(200);
  running--;
}
