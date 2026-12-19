import {
  condition,
  defineSignal,
  proxyActivities,
  setHandler,
} from '@temporalio/workflow';
import type * as activities from '../activities.ts';

const { createQuote, inspectSafety, repairDevice, chargeCard } =
  proxyActivities<typeof activities>({ startToCloseTimeout: '10 seconds' });

export const approve = defineSignal('approve');
export const pickUp = defineSignal('pickUp');

export async function repairWorkflow(id: string): Promise<string> {
  let approved = false;
  let pickedUp = false;
  setHandler(approve, () => {
    approved = true;
  });
  setHandler(pickUp, () => {
    pickedUp = true;
  });
  const price = await createQuote(id);
  await condition(() => approved);
  await inspectSafety(id);
  await repairDevice(id);
  await condition(() => pickedUp);
  await chargeCard(id, price);
  return 'delivered';
}
