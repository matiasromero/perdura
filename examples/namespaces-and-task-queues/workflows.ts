import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';
import { queues } from './queues.ts';

const { createQuote } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
});

const { orderPart } = proxyActivities<typeof activities>({
  taskQueue: queues.parts,
  startToCloseTimeout: '1 minute',
});

export async function repairWorkflow(id: string): Promise<number> {
  const price = await createQuote(id);
  await orderPart(id);
  return price;
}
