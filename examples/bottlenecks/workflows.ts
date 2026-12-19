import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { findPrice } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
});

export async function repairWorkflow(device: string): Promise<number> {
  return await findPrice(device);
}
