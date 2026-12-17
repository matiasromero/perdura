import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const { workflowId } = await client.workflow.start('repairWorkflow', {
  taskQueue: 'repairs',
  workflowId: 'repair-17',
  args: ['17'],
});
console.log(workflowId);
await connection.close();
