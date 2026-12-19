import { ApplicationFailure, log } from '@temporalio/activity';

export async function orderPart(device: string): Promise<number> {
  if (device === 'tablet') {
    throw new Error('Supplier is down');
  }
  if (device === 'console') {
    throw ApplicationFailure.nonRetryable('Part discontinued');
  }
  log.info(`Part ordered for the ${device}`);
  return device === 'phone' ? 0 : 3;
}

export async function textCustomer(device: string): Promise<void> {
  log.info(`Your ${device} is ready`);
}
