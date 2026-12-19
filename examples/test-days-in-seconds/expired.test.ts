import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { TestWorkflowEnvironment } from '@temporalio/testing';
import { Worker } from '@temporalio/worker';
import type { Quote } from './activities.ts';
import { quoteWorkflow } from './workflows.ts';

let env: TestWorkflowEnvironment;
before(async () => {
  env = await TestWorkflowEnvironment
    .createTimeSkipping();
});
after(() => env?.teardown());

test('a quote nobody answers expires on day 3', async () => {
  const reminded: string[] = [];
  const expired: string[] = [];
  const worker = await Worker.create({
    connection: env.nativeConnection,
    taskQueue: 'expired',
    workflowsPath: fileURLToPath(new URL('./workflows.ts', import.meta.url)),
    activities: {
      createQuote: async (id: string) => ({ id, customer: 'Ana', price: 120 }),
      remindCustomer: async (quote: Quote) => {
        reminded.push(quote.id);
      },
      expireQuote: async (quote: Quote) => {
        expired.push(quote.id);
      },
    },
  });

  const result = await worker.runUntil(
    env.client.workflow.execute(quoteWorkflow, {
      taskQueue: 'expired',
      workflowId: 'quote-17',
      args: ['17'],
    }),
  );

  assert.equal(result, 'expired');
  assert.deepEqual(reminded, ['17']);
  assert.deepEqual(expired, ['17']);
});
