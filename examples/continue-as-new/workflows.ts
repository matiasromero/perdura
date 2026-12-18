import {
  allHandlersFinished,
  condition,
  continueAsNew,
  defineQuery,
  defineSignal,
  proxyActivities,
  setHandler,
  workflowInfo,
} from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { textCustomer } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

export interface DeviceFile {
  owner: string;
  visits: number;
}

export const visit = defineSignal('visit');
export const newOwner = defineSignal<[string]>('newOwner');
export const getFile = defineQuery<DeviceFile>('getFile');

export async function deviceFileWorkflow(file: DeviceFile): Promise<void> {
  setHandler(visit, () => {
    file.visits += 1;
  });
  setHandler(newOwner, async (owner) => {
    await textCustomer(owner);
    file.owner = owner;
  });
  setHandler(getFile, () => file);

  await condition(() => workflowInfo().continueAsNewSuggested);
  await condition(allHandlersFinished);
  await continueAsNew<typeof deviceFileWorkflow>(file);
}
