import { defineSearchAttributeKey } from '@temporalio/common';
import { proxyActivities, workflowInfo } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { writeReport } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

const scheduledStart = defineSearchAttributeKey(
  'TemporalScheduledStartTime',
  'DATETIME',
);

export async function reportWorkflow(): Promise<string> {
  const { typedSearchAttributes, startTime } = workflowInfo();
  const scheduledAt =
    typedSearchAttributes.get(scheduledStart) ?? startTime;
  return await writeReport(scheduledAt.toISOString());
}
