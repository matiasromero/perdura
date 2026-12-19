import {
  condition,
  defineSignal,
  proxyActivities,
  setHandler,
} from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { createQuote, remindCustomer, expireQuote } = proxyActivities<
  typeof activities
>({ startToCloseTimeout: '10 seconds' });

export const approve = defineSignal('approve');

export async function quoteWorkflow(id: string): Promise<string> {
  let approved = false;
  setHandler(approve, () => {
    approved = true;
  });

  const quote = await createQuote(id);
  await condition(() => approved, '1 day');
  if (approved) return 'approved';
  await remindCustomer(quote);
  await condition(() => approved, '2 days');
  if (approved) return 'approved';
  await expireQuote(quote);
  return 'expired';
}
