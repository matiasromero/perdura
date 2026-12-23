import {
  condition,
  defineSignal,
  proxyActivities,
  setHandler,
} from '@temporalio/workflow';
import type * as activities from '../activities.ts';

const { createQuote, orderPart, chargeCard } = proxyActivities<
  typeof activities
>({ startToCloseTimeout: '10 seconds' });

export const approve = defineSignal('approve');

export async function repairWorkflow(id: string): Promise<string> {
  let approved = false;
  setHandler(approve, () => {
    approved = true;
  });
  const price = await createQuote(id);
  if (!(await condition(() => approved, '3 days'))) {
    return 'expired';
  }
  await orderPart(id);
  await chargeCard(id, price + 15);
  return 'repaired';
}
