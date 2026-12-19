import { Client, Connection } from '@temporalio/client';
import { branch, customerId } from './search-attributes.ts';

const repairs = [
  ['21', 'phone', 'centro', 'c-2291'],
  ['22', 'laptop', 'centro', 'c-2291'],
  ['23', 'tablet', 'centro', 'c-1408'],
  ['24', 'laptop', 'centro', 'c-3310'],
  ['25', 'console', 'centro', 'c-0577'],
  ['26', 'phone', 'norte', 'c-4120'],
  ['27', 'laptop', 'norte', 'c-1987'],
  ['28', 'tablet', 'norte', 'c-2650'],
  ['29', 'phone', 'sur', 'c-0034'],
  ['30', 'laptop', 'sur', 'c-3802'],
  ['31', 'phone', 'sur', 'c-1166'],
  ['32', 'laptop', 'sur', 'c-2741'],
];

const connection = await Connection.connect();
const client = new Client({ connection });

for (const [id, device, shop, customer] of repairs) {
  await client.workflow.start('repairWorkflow', {
    taskQueue: 'repairs',
    workflowId: `repair-${id}`,
    args: [device],
    typedSearchAttributes: [
      { key: branch, value: shop },
      { key: customerId, value: customer },
    ],
  });
}
console.log(`Started ${repairs.length} repairs`);
await connection.close();
