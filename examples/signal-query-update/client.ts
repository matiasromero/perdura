import { Client, Connection } from '@temporalio/client';
import { answerQuote, getStatus, partShipped } from './workflows.ts';

const connection = await Connection.connect();
const client = new Client({ connection });
const handle = client.workflow.getHandle('repair-17');

switch (process.argv[2]) {
  case 'start':
    await client.workflow.start('repairWorkflow', {
      taskQueue: 'repairs',
      workflowId: 'repair-17',
      args: ['17'],
    });
    console.log('started repair-17');
    break;
  case 'status':
    console.log(await handle.query(getStatus));
    break;
  case 'shipped':
    await handle.signal(partShipped, { tracking: 'TRK-17' });
    console.log('signal sent');
    break;
  case 'approve':
    console.log(
      await handle.executeUpdate(answerQuote, { args: [{ approved: true }] }),
    );
    break;
}
await connection.close();
