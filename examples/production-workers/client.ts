import { Client, Connection } from '@temporalio/client';
import { TASK_QUEUE } from './shared.ts';

const connection = await Connection.connect();
const client = new Client({ connection });

const result = await client.workflow.execute('repairWorkflow', {
  taskQueue: TASK_QUEUE,
  workflowId: 'repair-17',
  args: ['repair-17'],
});
console.log(result);
await connection.close();
