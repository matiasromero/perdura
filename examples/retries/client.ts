import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const [model = 'x200', workflow = 'repairWorkflow'] = process.argv.slice(2);
const result = await client.workflow.execute(workflow, {
  taskQueue: 'repairs',
  workflowId: `${workflow}-${model}`,
  args: [model],
});
console.log(result);
await connection.close();
