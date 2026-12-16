import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { NativeConnection, Worker } from '@temporalio/worker';
import * as activities from '../activities.ts';

const [, , address, taskQueue] = process.argv;
const path = (file: string) => fileURLToPath(new URL(file, import.meta.url));

// Announces each call and leaves time to kill the process in the middle of it.
const slow =
  <A extends unknown[], R>(name: string, activity: (...args: A) => Promise<R>) =>
  async (...args: A) => {
    process.send?.(name);
    await wait(2_000);
    return activity(...args);
  };

const worker = await Worker.create({
  connection: await NativeConnection.connect({ address }),
  workflowsPath: path('../workflows.ts'),
  interceptors: { workflowModules: [path('./short-timers.ts')] },
  activities: {
    createQuote: slow('createQuote', activities.createQuote),
    remindCustomer: slow('remindCustomer', activities.remindCustomer),
  },
  taskQueue,
});
process.send?.('ready');
await worker.run();
