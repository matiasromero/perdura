import { fileURLToPath } from 'node:url';
import { Client, Connection } from '@temporalio/client';
import { Worker } from '@temporalio/worker';

const connection = await Connection.connect();
const client = new Client({ connection });
const history = await client.workflow.getHandle('repair-17').fetchHistory();
await connection.close();

await Worker.runReplayHistory(
  { workflowsPath: fileURLToPath(new URL('./workflows.ts', import.meta.url)) },
  history,
);
console.log('This change is safe for repair-17');
