import {
  condition,
  defineSignal,
  proxyActivities,
  setHandler,
} from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { findPrice, textCustomer, orderPart, repairDevice, chargeCard } =
  proxyActivities<typeof activities>({
    startToCloseTimeout: '10 seconds',
  });

export const approve = defineSignal('approve');
export const partArrived = defineSignal('partArrived');

export async function repairWorkflow(id: string) {
  let approved = false;
  let arrived = false;
  setHandler(approve, () => {
    approved = true;
  });
  setHandler(partArrived, () => {
    arrived = true;
  });
  const price = await findPrice(id);
  await textCustomer(id, `Your quote: ${price} USD`);
  await condition(() => approved);
  await orderPart(id);
  await condition(() => arrived);
  await repairDevice(id);
  await chargeCard(id, price);
  return 'repaired';
}
