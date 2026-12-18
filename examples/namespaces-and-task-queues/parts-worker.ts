import { Worker } from '@temporalio/worker';
import { orderPart } from './activities.ts';
import { queues } from './queues.ts';

const worker = await Worker.create({
  namespace: 'workshop-prd',
  taskQueue: queues.parts,
  activities: { orderPart },
});
await worker.run();
