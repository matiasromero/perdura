import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const result = await client.workflow.execute('chargeWorkflow', {
  taskQueue: 'payments',
  workflowId: 'charge-17',
  args: ['17'],
});
console.log(result);
await connection.close();
