import { Client, Connection } from '@temporalio/client';

const id = process.argv[2] ?? '17';
const connection = await Connection.connect();
const client = new Client({ connection });

const { workflowId } = await client.workflow.start('repairWorkflow', {
  taskQueue: 'repairs',
  workflowId: `repair-${id}`,
  args: [id],
});
console.log(`${workflowId} is waiting for approval`);
await connection.close();
