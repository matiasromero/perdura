import type { Duration } from '@temporalio/common';
import { proxyActivities, sleep } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { createQuote, remindCustomer, expireQuote } = proxyActivities<
  typeof activities
>({ startToCloseTimeout: '10 seconds' });

export async function quoteWorkflow(
  id: string,
  remindAfter: Duration = '1 day',
  expireAfter: Duration = '2 days',
) {
  const quote = await createQuote(id);
  await sleep(remindAfter);
  await remindCustomer(quote);
  await sleep(expireAfter);
  await expireQuote(quote);
}
