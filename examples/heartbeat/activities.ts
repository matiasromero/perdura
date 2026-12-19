import { activityInfo, heartbeat, sleep } from '@temporalio/activity';

export async function copyData(device: string): Promise<string> {
  const { heartbeatDetails, attempt, scheduledTimestampMs } = activityInfo();
  const at = () => Math.round((Date.now() - scheduledTimestampMs) / 1000);
  const copied: number = heartbeatDetails ?? 0;
  console.log(`attempt ${attempt} starts at ${at()} s, after block ${copied}`);
  for (let block = copied + 1; block <= 60; block++) {
    await sleep(1_000); // Copies one block of the disk.
    if (attempt === 1 && block === 48) {
      console.log(`attempt ${attempt} dies at ${at()} s, after block ${block}`);
      // Simulates a crash: the Worker dies with 48 of 60 blocks copied.
      process.kill(process.pid, 'SIGKILL');
    }
    heartbeat(block);
  }
  console.log(`attempt ${attempt} ends at ${at()} s, after block 60`);
  return `${device}: 60 blocks copied`;
}
