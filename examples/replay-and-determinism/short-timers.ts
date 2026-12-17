import type { WorkflowInterceptorsFactory } from '@temporalio/workflow';

// For record.ts only: 3 days last 20 seconds.
export const interceptors: WorkflowInterceptorsFactory = () => ({
  outbound: [
    {
      startTimer: (input, next) => next({ ...input, durationMs: input.durationMs / 12_960 }),
    },
  ],
});
