import {
  log,
  proxyActivities,
  sleep,
  upsertSearchAttributes,
} from '@temporalio/workflow';
import type * as activities from './activities.ts';
import { stage, stageSince } from './search-attributes.ts';

const { orderPart, textCustomer } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
});

function moveTo(name: string) {
  upsertSearchAttributes([
    { key: stage, value: name },
    { key: stageSince, value: new Date() },
  ]);
  log.info(`Stage ${name}`);
}

export async function repairWorkflow(device: string) {
  moveTo('waiting-part');
  const days = await orderPart(device);
  if (days > 0) await sleep(`${days} days`);
  moveTo('ready');
  await textCustomer(device);
}
