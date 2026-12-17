// Records the Event Histories the simulator shows. It starts a local Temporal
// server, kills the Worker at each moment and saves what the service kept.
import { fork, spawn, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { Client, Connection } from '@temporalio/client';
import proto from '@temporalio/proto';
import { repairWorkflow } from '../workflows.ts';

const { EventType } = proto.temporal.api.enums.v1;
const address = 'localhost:7333';
const output = new URL('../../../../src/simulator/histories/', import.meta.url);

const crashes = ['quote', 'wait', 'reminder'] as const;
type Crash = (typeof crashes)[number];

async function connect() {
  for (let attempt = 0; ; attempt++) {
    try {
      return await Connection.connect({ address });
    } catch (error) {
      if (attempt === 30) throw error;
      await wait(500);
    }
  }
}

async function message(worker: ChildProcess, expected: string) {
  for (;;) {
    const [received] = await once(worker, 'message');
    if (received === expected) return;
  }
}

async function startWorker(taskQueue: string) {
  const worker = fork(fileURLToPath(new URL('./worker.ts', import.meta.url)), [address, taskQueue], {
    execArgv: ['--import', 'tsx'],
  });
  await message(worker, 'ready');
  return worker;
}

async function kill(worker: ChildProcess) {
  worker.kill('SIGKILL');
  await once(worker, 'exit');
}

async function record(client: Client, crash: Crash) {
  const taskQueue = `record-${crash}`;
  let worker = await startWorker(taskQueue);
  const quoting = message(worker, 'createQuote');
  const handle = await client.workflow.start(repairWorkflow, {
    taskQueue,
    workflowId: `repair-${crash}`,
    args: ['17'],
  });
  const types = async () =>
    ((await handle.fetchHistory()).events ?? []).map((event) => event.eventType);
  const until = async (type: number) => {
    while (!(await types()).includes(type)) await wait(250);
  };

  await quoting;
  if (crash === 'quote') await kill(worker);
  if (crash === 'wait') {
    await until(EventType.EVENT_TYPE_TIMER_STARTED);
    await kill(worker);
    await until(EventType.EVENT_TYPE_TIMER_FIRED);
  }
  if (crash === 'reminder') {
    await message(worker, 'remindCustomer');
    await kill(worker);
  }
  if (crash === 'quote' || crash === 'reminder') await wait(12_000); // Start-To-Close Timeout
  worker = await startWorker(taskQueue);

  await handle.result();
  const history = (await handle.fetchHistory()).events ?? [];
  const events = history.map((event) => {
    const started = event.activityTaskStartedEventAttributes;
    const completed = event.activityTaskCompletedEventAttributes;
    const scheduledId = Number((started ?? completed)?.scheduledEventId);
    const result = completed?.result?.payloads?.[0]?.data;
    const scheduled = history.find(({ eventId }) => Number(eventId) === scheduledId) ?? event;
    return {
      id: Number(event.eventId),
      type: EventType[event.eventType ?? 0]
        .replace('EVENT_TYPE_', '')
        .toLowerCase()
        .replace(/(?:^|_)(\w)/g, (_, letter: string) => letter.toUpperCase()),
      activity: scheduled.activityTaskScheduledEventAttributes?.activityType?.name ?? undefined,
      attempt: started?.attempt ?? undefined,
      // What the Activity returned. Nothing, when it returns void.
      result: result?.length ? (JSON.parse(Buffer.from(result).toString()) as string) : undefined,
    };
  });
  await kill(worker);
  return events;
}

const server = spawn(
  process.env.TEMPORAL_CLI ?? 'temporal',
  ['server', 'start-dev', '--headless', '--port', '7333', '--log-level', 'error'],
  { stdio: 'inherit' },
);
try {
  const connection = await connect();
  const client = new Client({ connection });
  await mkdir(output, { recursive: true });
  await Promise.all(
    crashes.map(async (crash) => {
      const events = await record(client, crash);
      const rows = events.map((event) => `  ${JSON.stringify(event)}`);
      await writeFile(new URL(`${crash}.json`, output), `[\n${rows.join(',\n')}\n]\n`);
      console.log(`${crash}: ${events.length} events`);
    }),
  );
  await connection.close();
} finally {
  server.kill();
}
