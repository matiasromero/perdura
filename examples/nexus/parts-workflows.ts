import { proxyActivities } from '@temporalio/workflow';
import type * as activities from './parts-activities.ts';
import type { PartRequest, Reservation } from './service.ts';

const { holdPart } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

export async function reservePartWorkflow(
  request: PartRequest,
): Promise<Reservation> {
  const reservationId = await holdPart(request.part, request.repairId);
  return { reservationId };
}
