import type { WorkflowInterceptorsFactory } from '@temporalio/workflow';

// Records the real workflow without waiting 3 days. The wait is longer than the
// 10 seconds the service keeps a dead Worker's sticky queue, as 3 days would be.
export const interceptors: WorkflowInterceptorsFactory = () => ({
  outbound: [
    {
      startTimer: (input, next) => next({ ...input, durationMs: 20_000 }),
    },
  ],
});
