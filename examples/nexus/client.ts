import { Client, Connection } from '@temporalio/client';

const [workflow = 'repairWorkflow', id = '17'] = process.argv.slice(2);
const connection = await Connection.connect();
const client = new Client({ connection, namespace: 'workshop-prd' });

const result = await client.workflow.execute(workflow, {
  taskQueue: 'repairs',
  workflowId: `repair-${id}`,
  args: [id],
});
console.log(`repair-${id}:`, result);
await connection.close();
