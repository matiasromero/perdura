import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';
import * as activities from './activities.ts';
import { TASK_QUEUE } from './shared.ts';

const worker = await Worker.create({
  workflowBundle: {
    codePath: fileURLToPath(
      new URL('./workflow-bundle.js', import.meta.url),
    ),
  },
  activities,
  taskQueue: TASK_QUEUE,
  shutdownGraceTime: '25 seconds',
});
await worker.run();
