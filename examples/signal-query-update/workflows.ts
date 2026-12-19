import {
  condition,
  defineQuery,
  defineSignal,
  defineUpdate,
  proxyActivities,
  setHandler,
} from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { orderPart, repairDevice } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
});

export const getStatus = defineQuery<string>('getStatus');
export const partShipped = defineSignal<[{ tracking: string }]>(
  'partShipped',
);
export const answerQuote = defineUpdate<string, [{ approved: boolean }]>(
  'answerQuote',
);

export async function repairWorkflow(id: string) {
  let status = 'waiting for an answer';
  let decision: string | undefined;
  let tracking: string | undefined;

  setHandler(getStatus, () => status);
  setHandler(partShipped, (shipment) => {
    tracking = shipment.tracking;
  });
  setHandler(
    answerQuote,
    (answer) => {
      decision = answer.approved ? 'approved' : 'rejected';
      status = decision;
      return decision;
    },
    {
      validator: (_answer) => {
        if (decision) throw new Error(`Quote already ${decision}`);
      },
    },
  );

  const answered = await condition(
    () => decision !== undefined,
    '3 days',
  );
  if (!answered) status = 'expired';
  if (decision !== 'approved') return status;
  status = 'waiting for the part';
  await orderPart(id);
  await condition(() => tracking !== undefined);
  status = `repairing, part ${tracking}`;
  await repairDevice(id);
  status = 'repaired';
  return status;
}
