import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { findPrice, orderPart, textCustomer, handleRepair } =
  proxyActivities<typeof activities>({
    startToCloseTimeout: '10 seconds',
  });

export async function repairWorkflow(device: string) {
  const price = await findPrice(device);
  if (price > 200) return 'not worth it';
  await orderPart(device);
  await textCustomer(device);
  return `${price} USD`;
}

export async function oneStepWorkflow(device: string) {
  return handleRepair(device);
}
