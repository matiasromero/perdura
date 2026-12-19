// Saves what the simulator shows: for each choice, the history of the charge
// and the charges the payment system registered. It needs a local server, and
// takes about 20 seconds.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Client, Connection } from '@temporalio/client';
import proto from '@temporalio/proto';
import {
  DefaultLogger,
  NativeConnection,
  Runtime,
  Worker,
} from '@temporalio/worker';
import * as plain from './activities.ts';
import * as keyed from './changes/with-key.ts';

const { EventType } = proto.temporal.api.enums.v1;
const output = new URL('../../src/simulator/histories/', import.meta.url);
mkdirSync(output, { recursive: true });
const port = process.env.PAYMENTS_PORT ?? '4242';
// Each failed attempt is a warning, with its stack.
Runtime.install({ logger: new DefaultLogger('ERROR') });

const client = new Client({ connection: await Connection.connect() });
const connection = await NativeConnection.connect({});

// Where payments.ts cuts the first request, and which chargeCard runs.
const choices = {
  'lost-answer': { cut: 'after', activities: plain },
  'lost-request': { cut: 'before', activities: plain },
  'with-key': { cut: 'after', activities: keyed },
};
const charges: Record<string, unknown> = {};

for (const [choice, { cut, activities }] of Object.entries(choices)) {
  const payments = spawn('node', ['payments.ts'], {
    cwd: import.meta.dirname,
    env: { ...process.env, CUT: cut },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await once(payments.stdout, 'data');

  const taskQueue = `record-${choice}`;
  const worker = await Worker.create({
    connection,
    workflowsPath: fileURLToPath(new URL('./workflows.ts', import.meta.url)),
    activities,
    taskQueue,
  });
  const handle = await client.workflow.start('chargeWorkflow', {
    taskQueue,
    workflowId: `${taskQueue}-${Date.now()}`,
    args: ['17'],
  });
  await worker.runUntil(handle.result());

  const response = await fetch(`http://localhost:${port}/charges`);
  charges[choice] = await response.json();
  // The next payment system needs the port.
  payments.kill();
  await once(payments, 'exit');

  const events = (await handle.fetchHistory()).events ?? [];
  const rows = events.map((event) => {
    const started = event.activityTaskStartedEventAttributes;
    const completed = event.activityTaskCompletedEventAttributes;
    const scheduledId = Number((started ?? completed)?.scheduledEventId);
    const scheduled =
      events.find(({ eventId }) => Number(eventId) === scheduledId) ?? event;
    const activity =
      scheduled.activityTaskScheduledEventAttributes?.activityType?.name;
    const result = completed?.result?.payloads?.[0]?.data;
    return JSON.stringify({
      id: Number(event.eventId),
      type: EventType[event.eventType ?? 0]
        .replace('EVENT_TYPE', '')
        .toLowerCase()
        .replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase()),
      activity: activity ?? undefined,
      // After a failed attempt: the one that started, and how the last failed.
      attempt: started?.lastFailure ? started.attempt : undefined,
      failure: started?.lastFailure?.message ?? undefined,
      result: result?.length
        ? JSON.parse(Buffer.from(result).toString())
        : undefined,
    });
  });
  const file = new URL(`${choice}.json`, output);
  writeFileSync(file, `[\n  ${rows.join(',\n  ')}\n]\n`);
  console.log(`${choice}: ${events.length} events,`, charges[choice]);
}

const file = new URL('charges.json', output);
writeFileSync(file, `${JSON.stringify(charges, null, 2)}\n`);
await connection.close();
await client.connection.close();
