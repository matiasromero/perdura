import { Client, Connection } from '@temporalio/client';

const [command, workflow = 'repairWorkflow'] = process.argv.slice(2);
const connection = await Connection.connect();
const client = new Client({ connection });

if (command === 'start') {
  await client.workflow.start(workflow, {
    taskQueue: 'repairs',
    workflowId: 'repair-17',
    args: ['17'],
  });
  console.log(`started repair-17 with ${workflow}`);
}
if (command === 'cancel') {
  await client.workflow.getHandle('repair-17').cancel();
  console.log('cancellation requested for repair-17');
}
await connection.close();
