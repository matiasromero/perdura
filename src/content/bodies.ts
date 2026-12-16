import type { ComponentType } from "react";
import type { MDXComponents } from "mdx/types";
import type { Locale } from "@/i18n";
import type { Slug } from "./lessons";
import DurableExecutionEn from "./lessons/durable-execution.en.mdx";
import DurableExecutionEs from "./lessons/durable-execution.es.mdx";

export type LessonBody = {
  // One body per language: a missing translation does not compile.
  body: Record<Locale, ComponentType<{ components: MDXComponents }>>;
  reviewed: string;
};

export const bodies: Partial<Record<Slug, LessonBody>> = {
  "durable-execution": {
    body: { es: DurableExecutionEs, en: DurableExecutionEn },
    reviewed: "2026-12-16",
  },
};
