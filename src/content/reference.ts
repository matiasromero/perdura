import type { Slug } from "./lessons";

// The day the sheet and the glossary were last read against the documentation,
// and the SDK whose types their facts were checked against. They move only
// when those pages are read again, not when versions.ts is refreshed.
export const reviewed = "2026-12-19";
export const checkedSdk = "1.28.0";

// The sections of the timeouts-and-retries sheet, in the order the page shows
// them, each with the lesson that explains it, or null when none does. The
// questions are in reference.{es,en}.ts, the prose in
// reference/timeouts-and-retries.{es,en}.mdx.
export const sheet = [
  { id: "which-timeout", lesson: "timeouts" },
  { id: "activity-timeouts", lesson: "timeouts" },
  { id: "retry-policy", lesson: "retries" },
  { id: "non-retryable", lesson: "retries" },
  { id: "heartbeat", lesson: "heartbeat" },
  { id: "workflow-gets", lesson: "retries" },
  { id: "still-running", lesson: "idempotency" },
  { id: "where-retries-show", lesson: "retries" },
  { id: "workflow-timeouts", lesson: "timeouts" },
  { id: "activity-operations", lesson: "recover-from-a-bad-deploy" },
  { id: "local-activities", lesson: null },
  { id: "limits", lesson: null },
] as const satisfies readonly { id: string; lesson: Slug | null }[];

export type SheetId = (typeof sheet)[number]["id"];

// The table rows of the sheet that have an anchor, with their section. A row
// is a search result of its own, and the glossary can point at one.
export const rows = [
  { id: "start-to-close-timeout", section: "activity-timeouts" },
  { id: "schedule-to-close-timeout", section: "activity-timeouts" },
  { id: "schedule-to-start-timeout", section: "activity-timeouts" },
  { id: "heartbeat-timeout", section: "activity-timeouts" },
  { id: "workflow-execution-timeout", section: "workflow-timeouts" },
  { id: "workflow-run-timeout", section: "workflow-timeouts" },
  { id: "workflow-task-timeout", section: "workflow-timeouts" },
  { id: "activity-pause", section: "activity-operations" },
  { id: "activity-unpause", section: "activity-operations" },
  { id: "activity-reset", section: "activity-operations" },
  { id: "activity-update-options", section: "activity-operations" },
] as const satisfies readonly { id: string; section: SheetId }[];

export type RowId = (typeof rows)[number]["id"];

// Temporal's release stages and its Experimental marker, by the anchor of
// their row on the versions page. The name is English in both languages.
export const releases = {
  "pre-release": "Pre-release",
  "public-preview": "Public Preview",
  "general-availability": "General Availability",
  experimental: "Experimental",
} as const;

export type ReleaseId = keyof typeof releases;

// What the lessons use that is not stable yet, in the order of the versions
// page, with its label and the lessons that use it. Names are in
// reference.{es,en}.ts.
export const unstable = [
  {
    id: "activity-operations",
    release: "public-preview",
    lessons: ["retries", "recover-from-a-bad-deploy"],
  },
  { id: "workflow-pause", release: "pre-release", lessons: ["cancel-or-terminate"] },
  {
    id: "serverless-workers",
    release: "public-preview",
    lessons: ["who-does-what", "worker-versioning"],
  },
  { id: "serverless-workers-agentcore-modal", release: "pre-release", lessons: ["worker-versioning"] },
  {
    id: "upgrade-on-continue-as-new",
    release: "public-preview",
    lessons: ["continue-as-new", "worker-versioning"],
  },
  { id: "external-storage", release: "public-preview", lessons: ["data-size-and-privacy"] },
  { id: "temporal-proxy", release: "public-preview", lessons: ["data-size-and-privacy"] },
  { id: "cloud-migration", release: "pre-release", lessons: ["cloud-or-self-hosted"] },
  { id: "opentelemetry-v2", release: "experimental", lessons: ["find-and-follow"] },
  { id: "archival", release: "experimental", lessons: ["read-an-event-history"] },
  { id: "multi-cluster-replication", release: "experimental", lessons: ["idempotency"] },
  { id: "list-matching-times", release: "experimental", lessons: ["schedules"] },
  { id: "benign", release: "experimental", lessons: ["retries"] },
  { id: "nexus-rpc", release: "experimental", lessons: ["nexus"] },
] as const satisfies readonly { id: string; release: ReleaseId; lessons: readonly Slug[] }[];

export type UnstableId = (typeof unstable)[number]["id"];

// The texts of one language. Code is written between backticks.
export type ReferenceText = {
  // Each section's heading: the question it answers.
  sections: Record<SheetId, string>;
  // A row's title, which names it in search results and glossary links.
  rows: Record<RowId, string>;
  // `note` follows the label, as "the CLI marks it Experimental".
  unstable: Record<UnstableId, { name: string; note?: string }>;
};
