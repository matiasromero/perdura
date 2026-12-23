import { Client, Connection } from '@temporalio/client';

const connection = await Connection.connect();
const client = new Client({ connection });

await client.schedule.create({
  scheduleId: 'nightly-report',
  spec: {
    calendars: [{ hour: 6, minute: 0 }],
    timezone: 'America/Argentina/Buenos_Aires',
  },
  action: {
    type: 'startWorkflow',
    workflowType: 'reportWorkflow',
    workflowId: 'nightly-report',
    taskQueue: 'repairs',
  },
  policies: {
    overlap: 'BUFFER_ONE',
    catchupWindow: '1 day',
  },
});
console.log('Schedule nightly-report created');
await connection.close();
