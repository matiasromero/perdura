import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

await client.workflow.start('quoteWorkflow', {
  taskQueue: 'repairs',
  workflowId: 'quote-17',
  args: ['17', ...process.argv.slice(2)],
});
console.log(new Date().toISOString().slice(11, 19), 'started quote-17');
await connection.close();
