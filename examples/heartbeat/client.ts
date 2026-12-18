import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const result = await client.workflow.execute('repairWorkflow', {
  taskQueue: 'repairs',
  workflowId: 'repair-17',
  args: ['laptop'],
});
console.log(result);
await connection.close();
