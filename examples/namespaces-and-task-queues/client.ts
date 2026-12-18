import { Client, Connection } from '@temporalio/client';
import { queues } from './queues.ts';

const [namespace = 'workshop-prd', id = '17'] = process.argv.slice(2);
const connection = await Connection.connect();
const client = new Client({ connection, namespace });

const handle = await client.workflow.start('repairWorkflow', {
  taskQueue: queues.repairs,
  workflowId: `repair-${id}`,
  args: [id],
});
console.log(`${handle.workflowId} started in ${namespace}`);
await connection.close();
