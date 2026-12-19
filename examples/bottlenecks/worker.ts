import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';
import * as activities from './activities.ts';

const slots = Number(process.argv[2] ?? 5);
const worker = await Worker.create({
  workflowsPath: fileURLToPath(new URL('./workflows.ts', import.meta.url)),
  activities,
  taskQueue: 'repairs',
  maxConcurrentActivityTaskExecutions: slots,
});
console.log(`Worker with ${slots} Activity slots`);
await worker.run();
