import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const [workflow = 'repairWorkflow', device = 'phone'] = process.argv.slice(2);
const result = await client.workflow.execute(workflow, {
  taskQueue: 'repairs',
  workflowId: `${workflow}-${device}`,
  args: [device],
});
console.log(result);
await connection.close();
