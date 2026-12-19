import { setTimeout as wait } from 'node:timers/promises';
import { Client, Connection } from '@temporalio/client';
import type { ScheduleOverlapPolicy } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const overlap = (process.argv[2] ?? 'SKIP') as ScheduleOverlapPolicy;
const start = new Date(Math.ceil(Date.now() / 60_000) * 60_000 + 5_000);
const scheduleId = `overlap-${overlap}`;
console.log(`${scheduleId}: the first report is due at ${start.toISOString()}`);

const schedule = await client.schedule.create({
  scheduleId,
  spec: {
    intervals: [{ every: '10 seconds', offset: '5 seconds' }],
    startAt: start,
    endAt: new Date(start.getTime() + 30_000),
  },
  action: {
    type: 'startWorkflow',
    workflowType: 'reportWorkflow',
    workflowId: scheduleId,
    taskQueue: 'repairs',
  },
  policies: { overlap },
});

await wait(start.getTime() + 35_000 - Date.now());
while ((await schedule.describe()).info.runningActions.length) await wait(1000);
await wait(2000);

const since = (date?: Date) =>
  date ? `${Math.round((date.getTime() - start.getTime()) / 1000)} s` : '-';
const query =
  `TemporalScheduledById = '${scheduleId}' AND ` +
  `TemporalScheduledStartTime >= '${start.toISOString()}'`;
const runs = [];
for await (const run of client.workflow.list({ query })) runs.push(run);
runs.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
for (const { workflowId, startTime, closeTime, status } of runs) {
  const due = new Date(workflowId.slice(scheduleId.length + 1));
  console.log(
    `due ${since(due)}: started ${since(startTime)}, ` +
      `closed ${since(closeTime)}, ${status.name}`,
  );
}
const { info } = await schedule.describe();
console.log(`skipped: ${info.numActionsSkippedOverlap}`);
await schedule.delete();
await connection.close();
