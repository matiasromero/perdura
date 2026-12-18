import { Client, Connection } from '@temporalio/client';
import { loadClientConnectConfig } from '@temporalio/envconfig';

const { connectionOptions, namespace } = loadClientConnectConfig();
const connection = await Connection.connect(connectionOptions);
const client = new Client({ connection, namespace });

const id = process.argv[2] ?? '17';
const { workflowId } = await client.workflow.start('repairWorkflow', {
  taskQueue: 'repairs',
  workflowId: `repair-${id}`,
  args: [id],
});
console.log(`${workflowId} started in ${client.options.namespace}`);
await connection.close();
