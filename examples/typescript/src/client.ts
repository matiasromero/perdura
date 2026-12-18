import { Client, Connection } from '@temporalio/client';
import { repairWorkflow } from './workflows.ts';

const connection = await Connection.connect();
const client = new Client({ connection });

const id = process.argv[2] ?? '17';
await client.workflow.start(repairWorkflow, {
  taskQueue: 'repairs',
  workflowId: `repair-${id}`,
  args: [id],
});
console.log(`Started repair-${id}`);
await connection.close();
