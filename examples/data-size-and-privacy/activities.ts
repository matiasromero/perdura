import { activityInfo } from '@temporalio/activity';

export async function testDevice(device: string, unlockCode: string) {
  // The first attempt fails, as if the code were typed wrong.
  if (activityInfo().attempt < 2) {
    throw new Error(`The ${device} rejected the code ${unlockCode}`);
  }
  return 'screen cracked, battery at 71%';
}
