import { setTimeout } from 'node:timers/promises';
import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const handle = await client.workflow.start('deviceFileWorkflow', {
  taskQueue: 'repairs',
  workflowId: `device-${process.argv[2] ?? '17'}`,
  args: [{ owner: 'Ana', visits: 0 }],
});
await handle.signal('newOwner', 'Bruno');
for (let i = 0; i < 15; i++) {
  await setTimeout(200);
  await handle.signal('visit');
}

await setTimeout(3000);
console.log(await handle.query('getFile'));
await connection.close();
