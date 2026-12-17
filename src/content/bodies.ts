import type { ComponentType } from "react";
import type { MDXComponents } from "mdx/types";
import type { Locale } from "@/i18n";
import type { Slug } from "./lessons";
import DurableExecutionEn from "./lessons/durable-execution.en.mdx";
import DurableExecutionEs from "./lessons/durable-execution.es.mdx";
import FirstWorkflowEn from "./lessons/first-workflow.en.mdx";
import FirstWorkflowEs from "./lessons/first-workflow.es.mdx";
import HalfFinishedProcessEn from "./lessons/half-finished-process.en.mdx";
import HalfFinishedProcessEs from "./lessons/half-finished-process.es.mdx";
import ReadAnEventHistoryEn from "./lessons/read-an-event-history.en.mdx";
import ReadAnEventHistoryEs from "./lessons/read-an-event-history.es.mdx";
import ReplayAndDeterminismEn from "./lessons/replay-and-determinism.en.mdx";
import ReplayAndDeterminismEs from "./lessons/replay-and-determinism.es.mdx";
import WhoDoesWhatEn from "./lessons/who-does-what.en.mdx";
import WhoDoesWhatEs from "./lessons/who-does-what.es.mdx";
import WorkflowsAndActivitiesEn from "./lessons/workflows-and-activities.en.mdx";
import WorkflowsAndActivitiesEs from "./lessons/workflows-and-activities.es.mdx";

export type LessonBody = {
  // One body per language: a missing translation does not compile.
  body: Record<Locale, ComponentType<{ components: MDXComponents }>>;
  reviewed: string;
  // Its code runs in examples/, against the versions in the dictionary.
  tested: boolean;
};

export const bodies: Partial<Record<Slug, LessonBody>> = {
  "half-finished-process": {
    body: { es: HalfFinishedProcessEs, en: HalfFinishedProcessEn },
    reviewed: "2026-12-16",
    tested: false,
  },
  "durable-execution": {
    body: { es: DurableExecutionEs, en: DurableExecutionEn },
    reviewed: "2026-12-16",
    tested: true,
  },
  "who-does-what": {
    body: { es: WhoDoesWhatEs, en: WhoDoesWhatEn },
    reviewed: "2026-12-16",
    tested: true,
  },
  "first-workflow": {
    body: { es: FirstWorkflowEs, en: FirstWorkflowEn },
    reviewed: "2026-12-16",
    tested: true,
  },
  "workflows-and-activities": {
    body: { es: WorkflowsAndActivitiesEs, en: WorkflowsAndActivitiesEn },
    reviewed: "2026-12-17",
    tested: true,
  },
  "read-an-event-history": {
    body: { es: ReadAnEventHistoryEs, en: ReadAnEventHistoryEn },
    reviewed: "2026-12-17",
    tested: true,
  },
  "replay-and-determinism": {
    body: { es: ReplayAndDeterminismEs, en: ReplayAndDeterminismEn },
    reviewed: "2026-12-17",
    tested: true,
  },
};
