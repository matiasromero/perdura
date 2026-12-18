import { Client, Connection } from '@temporalio/client';
import { quoteWorkflow } from './workflows.ts';

const connection = await Connection.connect();
const client = new Client({ connection });

const result = await client.workflow.execute(quoteWorkflow, {
  taskQueue: 'repairs',
  workflowId: 'quote-1',
  args: ['phone'],
});
console.log(result);
await connection.close();
