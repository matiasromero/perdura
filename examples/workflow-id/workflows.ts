import { proxyActivities, sleep } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { createQuote, remindCustomer } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
});

export async function repairWorkflow(device: string) {
  await createQuote(device);
  await sleep('3 days');
  await remindCustomer(device);
}
