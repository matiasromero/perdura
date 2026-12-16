import type { Slug } from "./lessons";

// Every lesson has these four parts, each on its own page. The first one is
// the lesson's own address.
export const stages = ["idea", "practice", "explanation", "recap"] as const;
export type Stage = (typeof stages)[number];

export const lessonPath = (slug: Slug, stage: Stage = "idea") =>
  `learn/${slug}/${stage === "idea" ? "" : `${stage}/`}`;
