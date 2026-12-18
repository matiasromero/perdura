import { setTimeout } from 'node:timers/promises';
import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

const [workflow = 'allAtOnce', action] = process.argv.slice(2);
const laptops = Array.from({ length: 12 }, (_, i) => `laptop-${i + 1}`);
const started = Date.now();
const parent = await client.workflow.start(workflow, {
  taskQueue: 'repairs',
  workflowId: `company-${workflow}`,
  args: [laptops],
});
if (action === 'terminate') {
  await setTimeout(1000);
  await parent.terminate('The company took the laptops back');
  // Gives the Worker time to finish what it had started.
  await setTimeout(3000);
} else {
  await parent.result();
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`${laptops.length} laptops in ${seconds} s`);
}

const { status, historyLength } = await parent.describe();
console.log(`${workflow}: ${status.name}, ${historyLength} Events`);

const query = `ParentRunId = "${parent.firstExecutionRunId}"`;
const children = [];
for await (const child of client.workflow.list({ query })) {
  children.push(child);
}
if (children.length) {
  const events = children.reduce((sum, c) => sum + c.historyLength, 0);
  const statuses = [...new Set(children.map((c) => c.status.name))];
  console.log(`${children.length} children: ${statuses}, ${events} Events`);
}
await connection.close();
