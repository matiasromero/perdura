import { executeChild, proxyActivities } from '@temporalio/workflow';
import type * as activities from './activities.ts';

const { diagnoseDevice } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

export async function oneByOne(laptops: string[]) {
  const reports: string[] = [];
  for (const laptop of laptops) {
    reports.push(await diagnoseDevice(laptop));
  }
  return reports;
}

export async function allAtOnce(laptops: string[]) {
  return Promise.all(
    laptops.map((laptop) => diagnoseDevice(laptop)),
  );
}

export async function oneChildEach(laptops: string[]) {
  return Promise.all(
    laptops.map((laptop) =>
      executeChild(diagnosisWorkflow, {
        workflowId: `diagnosis-${laptop}`,
        args: [laptop],
      }),
    ),
  );
}

export async function diagnosisWorkflow(laptop: string) {
  return diagnoseDevice(laptop);
}
