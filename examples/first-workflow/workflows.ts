import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { createQuote } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
});

export async function quoteWorkflow(device: string): Promise<string> {
  const price = await createQuote(device);
  return `${device}: ${price} USD`;
}
