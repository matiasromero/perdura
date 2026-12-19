import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client, Connection } from '@temporalio/client';
import { Worker } from '@temporalio/worker';

test('an approved repair is charged the quoted price', async () => {
  const charged: number[] = [];
  const worker = await Worker.create({
    workflowsPath: fileURLToPath(new URL('./workflows.ts', import.meta.url)),
    activities: {
      createQuote: async () => 120,
      orderPart: async () => {},
      chargeCard: async (_id: string, amount: number) => {
        charged.push(amount);
      },
    },
    taskQueue: 'repairs-test',
  });
  const connection = await Connection.connect();
  const client = new Client({ connection });

  const result = await worker.runUntil(async () => {
    const repair = await client.workflow.start('repairWorkflow', {
      taskQueue: 'repairs-test',
      workflowId: `test-${Date.now()}`,
      args: ['17'],
    });
    await repair.signal('approve');
    return repair.result();
  });
  await connection.close();

  assert.equal(result, 'repaired');
  assert.deepEqual(charged, [120]);
});
