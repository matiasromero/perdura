import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';
import * as activities from './activities.ts';
import { dataConverter } from './codec.ts';

const plain = process.argv[2] === 'plain';

const worker = await Worker.create({
  workflowsPath: fileURLToPath(new URL('./workflows.ts', import.meta.url)),
  activities,
  taskQueue: 'repairs',
  dataConverter: plain ? undefined : dataConverter,
});
await worker.run();
