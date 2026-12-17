import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

for (const device of ['laptop', 'phone', 'tablet', 'console']) {
  const { workflowId } = await client.workflow.start('repairWorkflow', {
    taskQueue: 'repairs',
    workflowId: `repair-${device}`,
    args: [device],
  });
  console.log(workflowId);
}
await connection.close();
