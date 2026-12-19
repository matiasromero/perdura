import {
  ActivityFailure,
  proxyActivities,
  TimeoutFailure,
} from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { orderPart } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
  scheduleToCloseTimeout: '2 minutes',
});

export async function repairWorkflow(device: string) {
  try {
    return await orderPart(device);
  } catch (err) {
    if (!(err instanceof ActivityFailure)) throw err;
    const cause =
      err.cause instanceof TimeoutFailure
        ? err.cause.timeoutType
        : err.cause?.message;
    return `no part (${err.retryState}): ${cause}`;
  }
}
