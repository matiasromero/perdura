import { serviceHandler } from 'nexus-rpc';
import {
  WorkflowRunOperationHandler,
  startWorkflow,
} from '@temporalio/nexus';
import { partsService } from './service.ts';
import { reservePartWorkflow } from './parts-workflows.ts';

export const partsHandler = serviceHandler(partsService, {
  reservePart: new WorkflowRunOperationHandler((ctx, request) =>
    startWorkflow(ctx, reservePartWorkflow, {
      workflowId: `reserve-${request.repairId}`,
      args: [request],
    }),
  ),
});
