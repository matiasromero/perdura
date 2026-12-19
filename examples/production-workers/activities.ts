import { activityInfo, sleep } from '@temporalio/activity';

export async function orderPart(repairId: string): Promise<string> {
  const { attempt, scheduledTimestampMs } = activityInfo();
  const at = () => Math.round((Date.now() - scheduledTimestampMs) / 1000);
  const log = (what: string) =>
    console.log(`orderPart ${repairId}: attempt ${attempt} ${what} ${at()} s`);
  log('sends the order at');
  try {
    // The supplier confirms in 20 s. This sleep stops if the Worker cancels.
    await sleep('20 seconds');
  } catch (err) {
    log('is cut at');
    throw err;
  }
  log('gets the confirmation at');
  return `part ordered for ${repairId}`;
}
