import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';
import { createQuote } from './activities.ts';
import { queues } from './queues.ts';

const worker = await Worker.create({
  namespace: 'workshop-prd',
  taskQueue: queues.repairs,
  workflowsPath: fileURLToPath(new URL('./workflows.ts', import.meta.url)),
  activities: { createQuote },
});
await worker.run();
