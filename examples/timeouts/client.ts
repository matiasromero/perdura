import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const [device = 'phone'] = process.argv.slice(2);
const result = await client.workflow.execute('repairWorkflow', {
  taskQueue: 'repairs',
  workflowId: `repair-${device}`,
  args: [device],
});
console.log(result);
await connection.close();
