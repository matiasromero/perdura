import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });
const devices = ['phone', 'laptop', 'tablet', 'console'];

const started = Date.now();
const repairs = [];
for (let n = 1; n <= 60; n++) {
  repairs.push(
    client.workflow.execute('repairWorkflow', {
      taskQueue: 'repairs',
      workflowId: `repair-${n}`,
      args: [devices[n % 4]],
    }),
  );
}
await Promise.all(repairs);
const seconds = (Date.now() - started) / 1000;
console.log(`60 repairs priced in ${seconds.toFixed(1)} s`);
await connection.close();
