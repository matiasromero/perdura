import type { Locale } from "@/i18n";

// What the code of the lessons was tested with. examples/package.json pins the
// SDK and Node.js; the Server and the Web UI are the ones CLI 1.10.2 ships
// with, which is what `temporal server start-dev` runs.
export const tested = {
  cli: "1.10.2",
  server: "1.32.3",
  ui: "2.56.4",
  sdk: "1.28.0",
  node: "24",
} as const;

// The day the latest releases below were read from GitHub. The versions page
// shows it; it is not a promise of the next review.
export const checked = "2026-12-19";

// The CLI release on which `describe-version` was last run: it still worked,
// and printed a warning that it is deprecated. Lesson 4.4 names this release,
// so a newer `latest.cli` does not change the sentence by itself.
export const describeVersionChecked = "1.11.0";

type Release = { version: string; date: string; url: string };

// The latest stable release of each component on that day, with the day it
// came out (UTC) and its page. Pre-releases do not count.
export const latest = {
  cli: {
    version: "1.11.0",
    date: "2026-12-17",
    url: "https://github.com/temporalio/cli/releases/tag/v1.11.0",
  },
  server: {
    version: "1.33.0",
    date: "2026-12-17",
    url: "https://github.com/temporalio/temporal/releases/tag/v1.33.0",
  },
  ui: {
    version: "2.61.0",
    date: "2026-12-16",
    url: "https://github.com/temporalio/ui/releases/tag/v2.61.0",
  },
  sdk: {
    version: "1.28.0",
    date: "2026-12-09",
    url: "https://github.com/temporalio/sdk-typescript/releases/tag/v1.28.0",
  },
} as const satisfies Partial<Record<keyof typeof tested, Release>>;

// The older Server lines that still get patches, newest first: the latest
// patch of each on that day. Both came out the same day.
export const patches = [
  {
    version: "1.32.4",
    date: "2026-12-18",
    url: "https://github.com/temporalio/temporal/releases/tag/v1.32.4",
  },
  {
    version: "1.31.7",
    date: "2026-12-18",
    url: "https://github.com/temporalio/temporal/releases/tag/v1.31.7",
  },
] as const satisfies readonly Release[];

// The sections of the versions page, in its order. The page writes each
// heading from its id; the page's contents and the reference index list them.
export const sections = [
  "tested",
  "what-changed",
  "your-versions",
  "compatibility",
  "then-and-now",
  "release-stages",
  "unstable",
  "sources",
] as const;

export type VersionsSectionId = (typeof sections)[number];

// The heading of each section, in each language.
export const headings: Record<Locale, Record<VersionsSectionId, string>> = {
  es: {
    tested: "Con qué se probó y qué hay hoy",
    "what-changed": "Lo que cambia para estas lecciones",
    "your-versions": "Cómo ver tus versiones",
    compatibility: "Compatibilidad",
    "then-and-now": "Lo que dicen muchos tutoriales y lo que vale hoy",
    "release-stages": "Qué significa cada etiqueta",
    unstable: "Lo que usan las lecciones y todavía no es estable",
    sources: "Notas de versión y fuentes",
  },
  en: {
    tested: "What was tested, and what is out today",
    "what-changed": "What changes for these lessons",
    "your-versions": "How to see your versions",
    compatibility: "Compatibility",
    "then-and-now": "What many tutorials say, and what holds today",
    "release-stages": "What each label means",
    unstable: "What the lessons use that is not stable yet",
    sources: "Release notes and sources",
  },
};
