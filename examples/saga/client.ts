import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const [workflow = 'repairWorkflow'] = process.argv.slice(2);
await client.workflow
  .execute(workflow, {
    taskQueue: 'repairs',
    workflowId: 'repair-17',
    args: ['17'],
  })
  .catch((err) => {
    let reason = err;
    while (reason.cause) reason = reason.cause;
    console.log(`The repair failed: ${reason.message}`);
  });
await connection.close();
