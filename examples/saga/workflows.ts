import { log, proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';

type Activities = typeof activities;

const { reservePart, bookTechnician, chargeCard } =
  proxyActivities<Activities>({
    scheduleToCloseTimeout: '10 seconds',
  });

const { releasePart, cancelTechnician, refundCard } =
  proxyActivities<Activities>({
    startToCloseTimeout: '10 seconds',
  });

export async function repairWorkflow(id: string) {
  const undo: (() => Promise<void>)[] = [];
  try {
    undo.push(() => releasePart(id));
    await reservePart(id);
    undo.push(() => cancelTechnician(id));
    await bookTechnician(id);
    undo.push(() => refundCard(id));
    await chargeCard(id);
  } catch (err) {
    undo.reverse();
    for (const compensate of undo) {
      try {
        await compensate();
      } catch (failure) {
        log.error('Compensation failed', { failure });
      }
    }
    throw err;
  }
}

export async function registerAfterWorkflow(id: string) {
  const undo: (() => Promise<void>)[] = [];
  try {
    await reservePart(id);
    undo.push(() => releasePart(id));
    await bookTechnician(id);
    undo.push(() => cancelTechnician(id));
    await chargeCard(id);
    undo.push(() => refundCard(id));
  } catch (err) {
    undo.reverse();
    for (const compensate of undo) {
      try {
        await compensate();
      } catch (failure) {
        log.error('Compensation failed', { failure });
      }
    }
    throw err;
  }
}
