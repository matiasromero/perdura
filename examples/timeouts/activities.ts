import { setTimeout as wait } from 'node:timers/promises';
import { activityInfo } from '@temporalio/activity';

export async function orderPart(device: string): Promise<string> {
  const { attempt, scheduledTimestampMs } = activityInfo();
  const at = () => Math.round((Date.now() - scheduledTimestampMs) / 1000);
  console.log(`${device}: attempt ${attempt} starts at ${at()} s`);
  if (device === 'phone' && attempt === 1) {
    await wait(3_000);
    // Simulates a crash: the Worker dies 3 seconds into the attempt.
    process.kill(process.pid, 'SIGKILL');
  }
  if (device === 'console') throw new Error('Supplier down');
  // The supplier answers in 5 seconds, or in 20 on the first laptop attempt.
  await wait(device === 'laptop' && attempt === 1 ? 20_000 : 5_000);
  console.log(`${device}: attempt ${attempt} ordered at ${at()} s`);
  return `part for the ${device}`;
}
