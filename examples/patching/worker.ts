import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';
import * as activities from './activities.ts';

const code = process.argv[2] ?? 'workflows.ts';
const worker = await Worker.create({
  workflowsPath: fileURLToPath(new URL(code, import.meta.url)),
  activities,
  taskQueue: 'repairs',
});
console.log(`Worker running ${code}`);
await worker.run();
