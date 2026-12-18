import { setTimeout } from 'node:timers/promises';

export async function diagnoseDevice(laptop: string): Promise<string> {
  console.log(`diagnoseDevice: ${laptop}`);
  await setTimeout(2000);
  return `${laptop}: ok`;
}
