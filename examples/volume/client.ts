import { setTimeout } from 'node:timers/promises';
import { Client, Connection } from '@temporalio/client';

const control = process.argv[2] ?? 'none';
const branches = { norte: 60, sur: 3, centro: 3 };
const connection = await Connection.connect();
const client = new Client({ connection });

function startRepair(branch: string, repair: string) {
  const urgent = control === 'priority' && repair === 'sur-1';
  const fair = control === 'fairness';
  return client.workflow.start('repairWorkflow', {
    taskQueue: 'repairs',
    workflowId: repair,
    args: [repair],
    priority: {
      priorityKey: urgent ? 1 : 3,
      fairnessKey: fair ? branch : '',
    },
  });
}

const started = Date.now();
const left: Record<string, number> = { ...branches };
let done = 0;
const repairs = [];
for (const [branch, count] of Object.entries(branches)) {
  // Sur and Centro load their repairs a second after Norte.
  if (branch === 'sur') await setTimeout(1000);
  for (let n = 1; n <= count; n++) {
    const repair = `${branch}-${n}`;
    const handle = await startRepair(branch, repair);
    repairs.push(
      handle.result().then(() => {
        done++;
        if (control === 'priority' && repair === 'sur-1') {
          console.log(`urgent sur-1 ran after ${done - 1} others`);
        }
        if (--left[branch] > 0) return;
        const seconds = ((Date.now() - started) / 1000).toFixed(1);
        console.log(`${branch} finished at ${seconds} s`);
      }),
    );
  }
}
await Promise.all(repairs);
await connection.close();
