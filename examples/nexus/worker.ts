import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';

const worker = await Worker.create({
  namespace: 'workshop-prd',
  taskQueue: 'repairs',
  workflowsPath: fileURLToPath(new URL('./workflows.ts', import.meta.url)),
});
await worker.run();
