import { createNexusServiceClient, executeChild } from '@temporalio/workflow';
import { partsService } from './service.ts';

export async function repairWithChild(id: string) {
  return await executeChild(
    'reservePartWorkflow',
    {
      taskQueue: 'parts',
      workflowId: `reserve-repair-${id}`,
      args: [{ repairId: `repair-${id}`, part: 'screen' }],
    },
  );
}

export async function repairWorkflow(id: string) {
  const parts = createNexusServiceClient({
    service: partsService,
    endpoint: 'parts',
  });
  return await parts.executeOperation(
    'reservePart',
    { repairId: `repair-${id}`, part: 'screen' },
    { scheduleToCloseTimeout: '1 day' },
  );
}
