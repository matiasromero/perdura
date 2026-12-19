import { readFileSync } from "node:fs";
import { levels } from "../src/content/lessons";

// A mutant changes the code, and every lesson runs the same code. So a mutation
// run tries the tests that repeat once per lesson on a few lessons only: in the
// order of the path, each one that brings something no earlier one has. That is
// a component (any <Name in its MDX, in either language, the simulators too),
// code that is tested or not, or being the first or the last lesson. Each one
// is still tried in both languages and every stage. So no <Name component can
// be left out: the first lesson that uses it is always in.
// These tests are a subset of the whole suite, with the same titles and bodies:
// whatever they detect, the whole suite detects. The score can come out lower
// than with every lesson, never higher. EVERY_LESSON=1 tries them all.
const lessons = levels.flatMap((level) => [...level.lessons]);
const seen = new Set<string>();
const sample = lessons.filter(({ slug, tested }, index) => {
  const mdx = ["es", "en"]
    .map((lang) => readFileSync(`src/content/lessons/${slug}.${lang}.mdx`, "utf8"))
    .join("\n");
  const traits = [
    ...[...mdx.matchAll(/<([A-Z]\w*)/g)].map(([, name]) => name),
    tested ? "tested" : "untested",
    ...(index === 0 ? ["first"] : []),
    ...(index === lessons.length - 1 ? ["last"] : []),
  ].filter((trait) => !seen.has(trait));
  for (const trait of traits) seen.add(trait);
  return traits.length > 0;
});

export const sampled =
  process.env.MUTATION === "1" && process.env.EVERY_LESSON !== "1"
    ? (slug: string) => sample.some((lesson) => lesson.slug === slug)
    : () => true;
