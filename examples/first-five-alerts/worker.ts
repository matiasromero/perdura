import { fileURLToPath } from 'node:url';
import { Runtime, Worker } from '@temporalio/worker';
import * as activities from './activities.ts';

const port = process.env.METRICS_PORT ?? '9464';
Runtime.install({
  telemetryOptions: {
    metrics: { prometheus: { bindAddress: `0.0.0.0:${port}` } },
  },
});

const worker = await Worker.create({
  workflowsPath: fileURLToPath(new URL('./workflows.ts', import.meta.url)),
  activities,
  taskQueue: 'repairs',
  // Two Activity slots, so that three quotes at once fill them.
  maxConcurrentActivityTaskExecutions: 2,
});
await worker.run();
