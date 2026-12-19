import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { chargeCard } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
  retry: { initialInterval: '5 seconds' },
});

export async function chargeWorkflow(repair: string) {
  return await chargeCard(repair);
}
