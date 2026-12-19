import { setTimeout as sleep } from 'node:timers/promises';
import { activityInfo, ApplicationFailure } from '@temporalio/activity';

function callSupplier(model: string, attempt: number) {
  // A fake supplier: it has no model x2000, and it answers 503
  // to the first five attempts for any other model.
  const { scheduledTimestampMs } = activityInfo();
  const at = Math.round((Date.now() - scheduledTimestampMs) / 1000);
  console.log(`${model}: attempt ${attempt} at ${at} s`);
  if (model === 'x2000') return 404;
  return attempt <= 5 ? 503 : 200;
}

export async function orderPartByHand(model: string) {
  for (let attempt = 1; ; attempt++) {
    const status = callSupplier(model, attempt);
    if (status === 200) return `${model} ordered`;
    if (status === 404) {
      throw new Error(`The supplier has no ${model}`);
    }
    await sleep(1000 * 2 ** (attempt - 1));
  }
}

export async function orderPart(model: string) {
  const { attempt } = activityInfo();
  const status = callSupplier(model, attempt);
  if (status === 200) return `${model} ordered`;
  if (status === 404) {
    throw ApplicationFailure.nonRetryable(
      `The supplier has no ${model}`,
      'UnknownModel',
    );
  }
  throw new Error(`The supplier answered ${status}`);
}
