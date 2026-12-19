import { Client, Connection } from '@temporalio/client';
import { defineSearchAttributeKey } from '@temporalio/common';
import { dataConverter } from './codec.ts';

const plain = process.argv[2] === 'plain';
const customerId = defineSearchAttributeKey('CustomerId', 'KEYWORD');

const connection = await Connection.connect();
const client = new Client({
  connection,
  dataConverter: plain ? undefined : dataConverter,
});

const result = await client.workflow.execute('repairWorkflow', {
  taskQueue: 'repairs',
  workflowId: plain ? 'repair-16' : 'repair-17',
  args: [{ device: 'phone', unlockCode: '4321' }],
  typedSearchAttributes: [{ key: customerId, value: 'c-2291' }],
});
console.log(result);
await connection.close();
