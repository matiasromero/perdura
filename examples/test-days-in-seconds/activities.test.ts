import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MockActivityEnvironment } from '@temporalio/testing';
import { remindCustomer } from './activities.ts';

test('a reminder without a customer name still goes out', async () => {
  const env = new MockActivityEnvironment();
  const text = await env.run(remindCustomer, {
    id: '17',
    customer: '',
    price: 120,
  });

  assert.equal(text, 'Your quote of 120 USD expires in 2 days.');
});
