import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';
import { holdPart } from './parts-activities.ts';
import { partsHandler } from './parts-handler.ts';

const [namespace = 'parts-prd'] = process.argv.slice(2);
const worker = await Worker.create({
  namespace,
  taskQueue: 'parts',
  workflowsPath: fileURLToPath(
    new URL('./parts-workflows.ts', import.meta.url),
  ),
  activities: { holdPart },
  nexusServices: [partsHandler],
});
await worker.run();
