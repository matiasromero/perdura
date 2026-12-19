import {
  CancellationScope,
  isCancellation,
  proxyActivities,
  sleep,
} from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { reservePart, releasePart, repairDevice } = proxyActivities<
  typeof activities
>({ startToCloseTimeout: '10 seconds' });

export async function repairWorkflow(id: string) {
  try {
    await reservePart(id);
    await sleep('3 days');
    await repairDevice(id);
  } catch (err) {
    if (isCancellation(err)) {
      await CancellationScope.nonCancellable(
        () => releasePart(id),
      );
    }
    throw err;
  }
}

export async function repairWithoutCleanup(id: string) {
  await reservePart(id);
  await sleep('3 days');
  await repairDevice(id);
}
