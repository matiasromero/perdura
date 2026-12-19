import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { TestWorkflowEnvironment } from '@temporalio/testing';
import { Worker } from '@temporalio/worker';
import type { Quote } from './activities.ts';
import { approve, quoteWorkflow } from './workflows.ts';

let env: TestWorkflowEnvironment;
before(async () => {
  env = await TestWorkflowEnvironment
    .createTimeSkipping();
});
after(() => env?.teardown());

test('a quote approved on day 2 does not expire', async () => {
  const reminded: string[] = [];
  const expired: string[] = [];
  const worker = await Worker.create({
    connection: env.nativeConnection,
    taskQueue: 'approved',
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

  const result = await worker.runUntil(async () => {
    const quote = await env.client.workflow.start(quoteWorkflow, {
      taskQueue: 'approved',
      workflowId: 'quote-17',
      args: ['17'],
    });
    await env.sleep('2 days');
    await quote.signal(approve);
    return quote.result();
  });

  assert.equal(result, 'approved');
  assert.deepEqual(reminded, ['17']);
  assert.deepEqual(expired, []);
});
