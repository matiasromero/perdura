import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { testDevice } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

export interface Repair {
  device: string;
  unlockCode: string;
}

export async function repairWorkflow(repair: Repair) {
  return await testDevice(repair.device, repair.unlockCode);
}
