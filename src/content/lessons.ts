// The whole path, in order. Titles and summaries live in path.{es,en}.ts, and
// each lesson in lessons/<slug>.{es,en}.mdx. `tested`: its code runs in
// examples/, against the versions in the dictionary.
export const levels = [
  {
    id: "orient",
    lessons: [
      {
        slug: "half-finished-process",
        reviewed: "2026-12-18",
        tested: false,
        sources: ["evaluate/why-temporal"],
      },
      {
        slug: "durable-execution",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "workflow-execution",
          "encyclopedia/event-history/event-history-typescript",
          "encyclopedia/detecting-activity-failures",
          "sticky-execution",
        ],
      },
      {
        slug: "who-does-what",
        reviewed: "2026-12-18",
        tested: true,
        sources: ["workers", "task-queue", "encyclopedia/temporal-client", "serverless-workers"],
      },
      {
        slug: "when-not-to-use-temporal",
        reviewed: "2026-12-18",
        tested: false,
        sources: [
          "evaluate/features/job-queue",
          "standalone-activity",
          "evaluate/why-temporal",
          "evaluate/use-cases-design-patterns",
          "design-patterns/saga-pattern",
          "self-hosted-guide/defaults",
          "evaluate/understanding-temporal",
          "best-practices/cost-optimization",
        ],
      },
    ],
  },
  {
    id: "build",
    lessons: [
      {
        slug: "first-workflow",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "develop/typescript/set-up-your-local-typescript",
          "develop/typescript/workers/run-worker-process",
          "develop/typescript/client/temporal-client",
          "cli/setup-cli",
        ],
      },
      {
        slug: "workflows-and-activities",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "workflow-definition",
          "activity-definition",
          "develop/typescript/workflows/basics",
          "encyclopedia/application-failures",
        ],
      },
      {
        slug: "read-an-event-history",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "workflow-execution/event",
          "references/events",
          "workflow-execution/limits",
          "cli/command-reference/workflow",
        ],
      },
      {
        slug: "workflow-id",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "workflow-execution/workflowid-runid",
          "develop/typescript/client/temporal-client",
          "temporal-service/temporal-server",
          "namespaces",
          "workflow-execution/continue-as-new",
          "workflow-execution/limits",
          "cli/command-reference/workflow",
        ],
      },
    ],
  },
  {
    id: "endure",
    lessons: [
      {
        slug: "replay-and-determinism",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "workflow-definition",
          "encyclopedia/event-history/event-history-typescript",
          "troubleshooting/execution-failures",
          "develop/typescript/best-practices/testing-suite",
        ],
      },
      {
        slug: "timeouts",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "encyclopedia/detecting-activity-failures",
          "develop/typescript/activities/timeouts",
          "evaluate/features/timeouts-and-retries",
          "encyclopedia/retry-policies",
          "encyclopedia/detecting-workflow-failures",
          "develop/typescript/workflows/timeouts",
        ],
      },
      {
        slug: "retries",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "encyclopedia/retry-policies",
          "encyclopedia/application-failures",
          "design-patterns/non-retryable-errors",
          "develop/typescript/activities/timeouts",
          "best-practices/error-handling",
          "develop/typescript/activities/benign-exceptions",
          "design-patterns/delayed-retry",
          "design-patterns/retry-metrics",
          "references/sdk-metrics",
          "demos/activity-retry-simulator",
        ],
      },
      {
        slug: "idempotency",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "activity-definition",
          "encyclopedia/retry-policies",
          "best-practices/error-handling",
          "cloud/high-availability/failovers",
          "temporal-service/multi-cluster-replication",
        ],
      },
      {
        slug: "heartbeat",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "encyclopedia/detecting-activity-failures",
          "develop/typescript/activities/timeouts",
          "develop/typescript/activities/execution",
          "design-patterns/long-running-activity",
        ],
      },
      {
        slug: "saga",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "design-patterns/saga-pattern",
          "best-practices/error-handling",
          "develop/typescript/workflows/cancellation-scopes",
          "encyclopedia/retry-policies",
          "design-patterns/distributed-transaction-patterns",
        ],
      },
    ],
  },
  {
    id: "wait",
    lessons: [
      {
        slug: "durable-timers",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "workflow-execution/timers-delays",
          "develop/typescript/workflows/timers",
          "design-patterns/delayed-start",
          "design-patterns/polling",
          "design-patterns/updatable-timer",
          "develop/typescript/workflows/schedules",
          "cron-job",
        ],
      },
      {
        slug: "signal-query-update",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "encyclopedia/workflow-message-passing",
          "develop/typescript/workflows/message-passing",
          "sending-messages",
          "handling-messages",
          "design-patterns/request-response-via-updates",
          "workflow-execution/limits",
        ],
      },
      {
        slug: "cancel-or-terminate",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "encyclopedia/workflow/cancellation-and-termination",
          "develop/typescript/workflows/cancellation-scopes",
          "develop/typescript/workflows/cancellation",
          "evaluate/features/cancellation-and-termination",
          "encyclopedia/workflow/workflow-pause",
        ],
      },
      {
        slug: "schedules",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "develop/typescript/workflows/schedules",
          "schedule",
          "cli/command-reference/schedule",
          "troubleshooting/schedule-missed-actions",
          "cron-job",
          "evaluate/features/schedules",
        ],
      },
      {
        slug: "child-workflows",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "child-workflows",
          "parent-close-policy",
          "develop/typescript/workflows/child-workflows",
          "design-patterns/parallel-execution",
          "workflow-execution/limits",
          "design-patterns/fanout-child-workflows",
          "design-patterns/child-workflows",
        ],
      },
      {
        slug: "continue-as-new",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "workflow-execution/continue-as-new",
          "develop/typescript/workflows/continue-as-new",
          "design-patterns/entity-workflow",
          "workflow-execution/limits",
          "design-patterns/continue-as-new",
          "design-patterns/batch-iterator",
          "develop/typescript/best-practices/entity-pattern",
          "references/events",
        ],
      },
    ],
  },
  {
    id: "change",
    lessons: [
      {
        slug: "test-days-in-seconds",
        reviewed: "2026-12-18",
        tested: false,
        sources: [
          "develop/typescript/best-practices/testing-suite",
          "develop/typescript/workflows/timers",
          "develop/safe-deployments",
          "best-practices/pre-production-testing",
          "workflow-execution/workflowid-runid",
        ],
      },
      {
        slug: "replay-in-ci",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "develop/safe-deployments",
          "develop/typescript/best-practices/testing-suite",
          "workflow-execution",
          "troubleshooting/execution-failures",
          "workflow-definition",
        ],
      },
      {
        slug: "patching",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "patching",
          "develop/typescript/workflows/versioning",
          "best-practices/worker",
          "production-deployment/worker-deployments/worker-versioning",
        ],
      },
      {
        slug: "worker-versioning",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "production-deployment/worker-deployments/worker-versioning",
          "worker-versioning",
          "production-deployment/worker-deployments/worker-versioning/roll-out-and-pin",
          "production-deployment/worker-deployments/worker-versioning/sunset-and-gc",
          "production-deployment/worker-deployments/kubernetes-controller",
          "production-deployment/worker-deployments/unversioned-to-versioned-migration",
        ],
      },
      {
        slug: "recover-from-a-bad-deploy",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "guides/recover-without-restart",
          "cli/command-reference/workflow",
          "production-deployment/worker-deployments/recover-pinned-workflows",
          "cli/command-reference/batch",
          "troubleshooting/execution-failures",
          "activity-operations",
        ],
      },
    ],
  },
  {
    id: "operate",
    lessons: [
      {
        slug: "cloud-or-self-hosted",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "evaluate/features/cloud-vs-self-hosted-features",
          "evaluate/cloud/actions",
          "evaluate/cloud/limits",
          "self-hosted-guide/deployment",
          "self-hosted-guide/security",
          "cloud/high-availability",
        ],
      },
      {
        slug: "production-workers",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "encyclopedia/workers/worker-shutdown",
          "develop/typescript/workers/run-worker-process",
          "best-practices/worker",
          "task-queue",
          "design-patterns/worker-specific-taskqueue",
        ],
      },
      {
        slug: "first-five-alerts",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "best-practices/worker-alerting",
          "references/sdk-metrics",
          "develop/typescript/platform/observability",
          "troubleshooting/execution-failures",
          "cloud/service-health",
          "cloud/worker-health",
        ],
      },
      {
        slug: "find-and-follow",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "search-attribute",
          "list-filter",
          "visibility",
          "develop/typescript/platform/observability",
          "develop/typescript/workers/interceptors",
          "encyclopedia/context-propagation",
        ],
      },
      {
        slug: "bottlenecks",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "develop/worker-performance",
          "troubleshooting/performance-bottlenecks",
          "troubleshooting/worker-capacity",
          "develop/worker-performance/configuration",
          "develop/worker-performance/runtime-tuning",
          "cloud/worker-health",
        ],
      },
      {
        slug: "data-size-and-privacy",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "production-deployment/data-encryption",
          "payload-codec",
          "troubleshooting/blob-size-limit-error",
          "workflow-execution/limits",
          "codec-server",
          "external-storage",
        ],
      },
    ],
  },
  {
    id: "design",
    lessons: [
      {
        slug: "namespaces-and-task-queues",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "best-practices/managing-namespace",
          "namespaces",
          "task-queue",
          "best-practices/multi-tenant-patterns",
          "design-patterns/worker-specific-taskqueue",
          "cloud/api-keys",
        ],
      },
      {
        slug: "nexus",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "nexus/how-nexus-works",
          "nexus/operations",
          "nexus/error-handling",
          "nexus/endpoints",
          "nexus/security",
          "develop/typescript/nexus/feature-guide",
        ],
      },
      {
        slug: "volume",
        reviewed: "2026-12-18",
        tested: true,
        sources: [
          "develop/task-queue-priority-fairness",
          "design-patterns/fairness",
          "design-patterns/priority-task-queues",
          "design-patterns/downstream-rate-limiting",
          "cloud/capacity-modes",
          "best-practices/managing-aps-limits",
        ],
      },
      {
        slug: "architecture-review",
        reviewed: "2026-12-18",
        tested: false,
        sources: [
          "design-patterns",
          "best-practices/pre-production-testing",
          "best-practices/cost-optimization",
          "evaluate/cloud/actions",
          "cloud/pricing",
          "design-patterns/entity-workflow",
        ],
      },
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
