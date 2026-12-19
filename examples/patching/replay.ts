import { fileURLToPath } from 'node:url';
import { Client, Connection } from '@temporalio/client';
import { Worker } from '@temporalio/worker';

const code = process.argv[2] ?? 'workflows.ts';
const connection = await Connection.connect();
const client = new Client({ connection });
const query = "WorkflowType = 'repairWorkflow'";
const histories = client.workflow.list({ query }).intoHistories();

const results = Worker.runReplayHistories(
  { workflowsPath: fileURLToPath(new URL(code, import.meta.url)) },
  histories,
);

for await (const { workflowId, error } of results) {
  if (error) console.log(`FAIL ${workflowId}\n  ${error.message}`);
  else console.log(`ok   ${workflowId}`);
}
await connection.close();
