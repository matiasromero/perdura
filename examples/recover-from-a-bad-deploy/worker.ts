import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';
import * as activities from './activities.ts';
import * as activities20 from './activities-2.0.ts';

const version = process.argv[2] ?? '1.0';
const code = new URL(`workflows-${version}.ts`, import.meta.url);

const worker = await Worker.create({
  workflowsPath: fileURLToPath(code),
  activities: version === '2.0' ? activities20 : activities,
  taskQueue: 'repairs',
});
console.log(`Worker ${version} running`);
await worker.run();
