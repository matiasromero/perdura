import { setTimeout as wait } from 'node:timers/promises';

export async function writeReport(scheduledAt: string): Promise<string> {
  const due = new Date(scheduledAt);
  const day = new Date(due.getTime() - 86_400_000).toISOString().slice(0, 10);
  const time = due.toISOString().slice(11, 19);
  console.log(`report due ${time}, for ${day}: starts`);
  // Simulates a slow run for overlap.ts: the one due at second 5 takes 25 s.
  await wait(due.getUTCSeconds() === 5 ? 25_000 : 3_000);
  console.log(`report due ${time}, for ${day}: done`);
  return `report for ${day}`;
}
