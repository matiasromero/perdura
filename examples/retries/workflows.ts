import {
  ActivityFailure,
  ApplicationFailure,
  proxyActivities,
} from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { orderPart } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
});

const { orderPartByHand } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

export async function repairWorkflow(model: string) {
  try {
    return await orderPart(model);
  } catch (err) {
    if (
      err instanceof ActivityFailure &&
      err.cause instanceof ApplicationFailure &&
      err.cause.type === 'UnknownModel'
    ) {
      return 'check the model with the customer';
    }
    throw err;
  }
}

export async function byHandWorkflow(model: string) {
  return orderPartByHand(model);
}
