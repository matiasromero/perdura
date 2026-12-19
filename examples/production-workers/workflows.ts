import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { orderPart } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

export async function repairWorkflow(repairId: string) {
  return await orderPart(repairId);
}
