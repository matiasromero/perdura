// The whole path, in order. Titles and summaries live in path.{es,en}.ts.
// A lesson becomes "ready" only when it exists in both languages: see bodies.ts.
export const levels = [
  {
    id: "orient",
    lessons: [
      { slug: "half-finished-process", sources: ["evaluate/why-temporal"] },
      {
        slug: "durable-execution",
        sources: [
          "workflow-execution",
          "encyclopedia/event-history/event-history-typescript",
          "encyclopedia/detecting-activity-failures",
          "sticky-execution",
        ],
      },
      {
        slug: "who-does-what",
        sources: ["workers", "task-queue", "encyclopedia/temporal-client", "serverless-workers"],
      },
      { slug: "when-not-to-use-temporal", sources: ["evaluate/understanding-temporal", "evaluate/features/job-queue"] },
    ],
  },
  {
    id: "build",
    lessons: [
      {
        slug: "first-workflow",
        sources: [
          "develop/typescript/set-up-your-local-typescript",
          "develop/typescript/workers/run-worker-process",
          "develop/typescript/client/temporal-client",
          "cli/setup-cli",
        ],
      },
      {
        slug: "workflows-and-activities",
        sources: [
          "workflow-definition",
          "activity-definition",
          "develop/typescript/workflows/basics",
          "encyclopedia/application-failures",
        ],
      },
      {
        slug: "read-an-event-history",
        sources: [
          "workflow-execution/event",
          "references/events",
          "workflow-execution/limits",
          "cli/command-reference/workflow",
        ],
      },
      { slug: "workflow-id", sources: ["workflow-execution/workflowid-runid"] },
    ],
  },
  {
    id: "endure",
    lessons: [
      {
        slug: "replay-and-determinism",
        sources: [
          "workflow-definition",
          "encyclopedia/event-history/event-history-typescript",
          "troubleshooting/execution-failures",
          "develop/typescript/best-practices/testing-suite",
        ],
      },
      { slug: "timeouts", sources: ["encyclopedia/detecting-activity-failures"] },
      { slug: "retries", sources: ["encyclopedia/retry-policies"] },
      { slug: "idempotency", sources: ["activity-definition"] },
      { slug: "heartbeat", sources: ["encyclopedia/detecting-activity-failures"] },
      { slug: "saga", sources: ["design-patterns/saga-pattern"] },
    ],
  },
  {
    id: "wait",
    lessons: [
      { slug: "durable-timers", sources: ["workflow-execution/timers-delays", "develop/typescript/workflows/timers"] },
      { slug: "signal-query-update", sources: ["encyclopedia/workflow-message-passing", "develop/typescript/workflows/message-passing"] },
      { slug: "cancel-or-terminate", sources: ["develop/typescript/workflows/cancellation"] },
      { slug: "schedules", sources: ["schedule", "develop/typescript/workflows/schedules"] },
      { slug: "child-workflows", sources: ["child-workflows"] },
      { slug: "continue-as-new", sources: ["workflow-execution/continue-as-new"] },
    ],
  },
  {
    id: "change",
    lessons: [
      { slug: "test-days-in-seconds", sources: ["develop/typescript/best-practices/testing-suite"] },
      { slug: "replay-in-ci", sources: ["develop/safe-deployments"] },
      { slug: "patching", sources: ["patching", "develop/typescript/workflows/versioning"] },
      { slug: "worker-versioning", sources: ["production-deployment/worker-deployments/worker-versioning"] },
      { slug: "recover-from-a-bad-deploy", sources: ["develop/safe-deployments"] },
    ],
  },
  {
    id: "operate",
    lessons: [
      { slug: "cloud-or-self-hosted", sources: ["evaluate/features/cloud-vs-self-hosted-features"] },
      { slug: "production-workers", sources: ["best-practices/worker", "develop/typescript/workers/run-worker-process"] },
      { slug: "first-five-alerts", sources: ["best-practices/worker-alerting", "references/sdk-metrics"] },
      { slug: "find-and-follow", sources: ["search-attribute", "develop/typescript/platform/observability"] },
      { slug: "bottlenecks", sources: ["develop/worker-performance"] },
      { slug: "data-size-and-privacy", sources: ["workflow-execution/limits", "payload-codec"] },
    ],
  },
  {
    id: "design",
    lessons: [
      { slug: "namespaces-and-task-queues", sources: ["best-practices/managing-namespace", "task-queue"] },
      { slug: "nexus", sources: ["nexus"] },
      { slug: "volume", sources: ["develop/task-queue-priority-fairness"] },
      { slug: "architecture-review", sources: ["design-patterns", "best-practices/pre-production-testing"] },
    ],
  },
] as const;

export type LevelId = (typeof levels)[number]["id"];
export type Slug = (typeof levels)[number]["lessons"][number]["slug"];

export type PathText = {
  levels: Record<LevelId, { name: string; outcome: string }>;
  // summary: the single idea. outcome: completes "After it you can…".
  lessons: Record<Slug, { title: string; summary: string; outcome: string }>;
};
