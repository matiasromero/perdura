import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';
import * as activities from './activities.ts';

const buildId = process.argv[2] ?? '1.0';
const behavior = process.argv[3] === 'auto' ? 'AUTO_UPGRADE' : 'PINNED';
const code = new URL(`workflows-${buildId}.ts`, import.meta.url);

const worker = await Worker.create({
  workflowsPath: fileURLToPath(code),
  activities,
  taskQueue: 'repairs',
  workerDeploymentOptions: {
    version: {
      deploymentName: 'workshop',
      buildId,
    },
    useWorkerVersioning: true,
    defaultVersioningBehavior: behavior,
  },
});
console.log(`Worker ${buildId} running, ${behavior}`);
await worker.run();
