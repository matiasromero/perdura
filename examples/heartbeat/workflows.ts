import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { copyData } = proxyActivities<typeof activities>({
  startToCloseTimeout: '90 seconds',
  heartbeatTimeout: '6 seconds',
});

export async function repairWorkflow(device: string): Promise<string> {
  return await copyData(device);
}
