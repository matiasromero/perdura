import { ApplicationFailure } from '@temporalio/activity';

export async function findPrice(device: string): Promise<number> {
  return device === 'laptop' ? 240 : 85;
}

export async function orderPart(device: string): Promise<string> {
  if (device === 'tablet') throw new Error('Supplier is down');
  if (device === 'console') throw ApplicationFailure.nonRetryable('Part discontinued');
  return `part-${device}`;
}

export async function textCustomer(device: string): Promise<void> {
  console.log(`Your ${device} is ready`);
}
