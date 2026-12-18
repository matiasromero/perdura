import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Worker } from '@temporalio/worker';

const folder = new URL('./histories/', import.meta.url);
const histories = [];
for (const file of await readdir(folder)) {
  const json = await readFile(new URL(file, folder), 'utf8');
  histories.push({ workflowId: file, history: JSON.parse(json) });
}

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
process.exitCode = failed > 0 ? 1 : 0;
