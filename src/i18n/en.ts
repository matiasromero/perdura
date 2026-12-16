import type { Dictionary } from "./es";

export const en: Dictionary = {
  languageName: "English",
  languageNav: "Language",
  title: "Perdura: learn Temporal from zero to production",
  description:
    "An independent site for learning Temporal.io in English and Spanish, with TypeScript examples you can break.",
  headline: ["The process dies.", "The work goes on."],
  lead: "Learn Temporal from zero to production, with examples you can break.",
  status: "The site is under construction.",
  followProgress: "Follow progress on GitHub",
  workerCaption: "Code the Worker runs. If the process dies, its memory is lost.",
  workerRunning: "Waiting 3 days",
  historyTitle: "History, kept by the service",
  historyNote:
    "Illustrative example. Events in between are left out, so the numbers skip.",
  columns: { id: "ID", event: "What happened", state: "State" },
  states: { started: "Started", scheduled: "Scheduled", completed: "Completed" },
  events: {
    workflowStarted: "The repair started",
    quoteScheduled: "A quote was requested",
    quoteCompleted: "The quote was ready",
    timerStarted: "The 3-day wait started",
  },
  version: "Version",
  disclaimer:
    "Independent project. Not affiliated with or endorsed by Temporal Technologies.",
};
