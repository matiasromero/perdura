import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const { workflow } = new Client({ connection });

const handle = await workflow.start('repairWorkflow', {
  taskQueue: 'repairs',
  workflowId: crypto.randomUUID(),
  args: ['17'],
});
console.log(`Workflow Id ${handle.workflowId}`);
console.log(`Run Id ${handle.firstExecutionRunId}`);
await connection.close();
