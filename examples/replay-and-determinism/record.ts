// Saves the histories the simulator shows: a repair that is waiting when the
// code changes. It needs a local server, and takes about a minute.
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { Client, Connection } from '@temporalio/client';
import proto from '@temporalio/proto';
import { NativeConnection, Worker } from '@temporalio/worker';
import * as activities from './activities.ts';

const { EventType } = proto.temporal.api.enums.v1;
const output = new URL('../../src/simulator/histories/', import.meta.url);
const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));
mkdirSync(output, { recursive: true });

const client = new Client({ connection: await Connection.connect() });
const connection = await NativeConnection.connect({});

async function startWorker(taskQueue: string, file: string) {
  const worker = await Worker.create({
    connection,
    workflowsPath: path(file),
    interceptors: { workflowModules: [path('./short-timers.ts')] },
    activities,
    taskQueue,
  });
  const stopped = worker.run();
  return async () => {
    worker.shutdown();
    await stopped;
  };
}

async function record(change: string) {
  const taskQueue = `record-${change}`;
  const handle = await client.workflow.start('repairWorkflow', {
    taskQueue,
    workflowId: `${taskQueue}-${Date.now()}`,
    args: ['17'],
  });
  const eventsSoFar = async () => (await handle.fetchHistory()).events ?? [];
  const until = async (type: number) => {
    while (!(await eventsSoFar()).some(({ eventType }) => eventType === type)) await wait(250);
  };

  let stop = await startWorker(taskQueue, './workflows.ts');
  await until(EventType.EVENT_TYPE_TIMER_STARTED);
  await stop();
  stop = await startWorker(taskQueue, `./changes/${change}.ts`);
  if (change === 'reorder') {
    // The service keeps trying, until the code is the one it knew.
    await until(EventType.EVENT_TYPE_WORKFLOW_TASK_FAILED);
    await wait(5_000);
    await stop();
    stop = await startWorker(taskQueue, './workflows.ts');
  }
  await handle.result();
  await stop();

  const events = await eventsSoFar();
  const rows = events.map((event) => {
    const completed = event.activityTaskCompletedEventAttributes;
    const scheduledId = Number(
      (event.activityTaskStartedEventAttributes ?? completed)?.scheduledEventId,
    );
    const scheduled = events.find(({ eventId }) => Number(eventId) === scheduledId) ?? event;
    const result = completed?.result?.payloads?.[0]?.data;
    return JSON.stringify({
      id: Number(event.eventId),
      type: EventType[event.eventType ?? 0]
        .replace('EVENT_TYPE', '')
        .toLowerCase()
        .replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase()),
      activity: scheduled.activityTaskScheduledEventAttributes?.activityType?.name ?? undefined,
      // What the Activity returned. Nothing, when it returns void.
      result: result?.length ? JSON.parse(Buffer.from(result).toString()) : undefined,
      failure: event.workflowTaskFailedEventAttributes?.failure?.message ?? undefined,
    });
  });
  writeFileSync(new URL(`${change}.json`, output), `[\n  ${rows.join(',\n  ')}\n]\n`);
  const at = (type: number) =>
    Number(events.find(({ eventType }) => eventType === type)?.eventTime?.seconds);
  const waited = at(EventType.EVENT_TYPE_TIMER_FIRED) - at(EventType.EVENT_TYPE_TIMER_STARTED);
  console.log(`${change}: ${events.length} events, waited ${waited} s`);
}

await Promise.all(['reorder', 'longer-wait', 'new-step'].map(record));
await connection.close();
await client.connection.close();
