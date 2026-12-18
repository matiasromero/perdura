import { proxyActivities, sleep } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { createQuote, remindCustomer } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
});

export async function repairWorkflow(id: string) {
  const quote = await createQuote(id);
  await sleep('1 minute');
  await remindCustomer(id, quote);
}
