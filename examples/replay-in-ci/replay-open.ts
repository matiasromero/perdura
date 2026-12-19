import { fileURLToPath } from 'node:url';
import { Client, Connection } from '@temporalio/client';
import { Worker } from '@temporalio/worker';

const connection = await Connection.connect();
const client = new Client({ connection });
const query =
  "WorkflowType = 'repairWorkflow' AND ExecutionStatus = 'Running'";
const histories = client.workflow.list({ query }).intoHistories();

const workflows = new URL('./workflows.ts', import.meta.url);
const results = Worker.runReplayHistories(
  { workflowsPath: fileURLToPath(workflows) },
  histories,
);

let failed = 0;
for await (const { workflowId, error } of results) {
  if (error) {
    failed++;
    console.log(`FAIL ${workflowId}\n  ${error.message}`);
  } else {
    console.log(`ok   ${workflowId}`);
  }
}
await connection.close();
process.exitCode = failed > 0 ? 1 : 0;
