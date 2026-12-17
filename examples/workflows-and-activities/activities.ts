import { activityInfo } from '@temporalio/activity';

export async function findPrice(device: string): Promise<number> {
  console.log(`findPrice: ${device}`);
  return device === 'laptop' ? 240 : 85;
}

export async function orderPart(device: string): Promise<void> {
  console.log(`orderPart: ${device}`);
}

export async function textCustomer(device: string): Promise<void> {
  console.log(`textCustomer: ${device}`);
  // The text service is down for the first two attempts.
  if (activityInfo().attempt < 3) throw new Error('Text service down');
}

export async function handleRepair(device: string) {
  const price = await findPrice(device);
  if (price > 200) return 'not worth it';
  await orderPart(device);
  await textCustomer(device);
  return `${price} USD`;
}
