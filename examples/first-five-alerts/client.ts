import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

for (const id of process.argv.slice(2)) {
  await client.workflow.start('repairWorkflow', {
    taskQueue: 'repairs',
    workflowId: `repair-${id}`,
    args: [id],
  });
  console.log(`repair-${id} started`);
}
await connection.close();
