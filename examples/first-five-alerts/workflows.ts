import {
  condition,
  defineSignal,
  proxyActivities,
  setHandler,
} from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { createQuote, orderPart } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

export const approve = defineSignal('approve');

export async function repairWorkflow(id: string): Promise<string> {
  let approved = false;
  setHandler(approve, () => {
    approved = true;
  });
  const price = await createQuote(id);
  await condition(() => approved);
  const part = await orderPart(id);
  return `${part}, ${price} USD`;
}
