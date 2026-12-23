"use client";

import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { histories, marksAt, simulate, type CrashFrame, type Marks } from "./crash-model";
import { Simulator } from "./simulator";

type Texts = Dictionary["simulator"];

// Next to a line of the code, what each Worker did on it.
const notes = (t: Pick<Texts, "marks">, marks: Marks, line: number) =>
  (["A", "B"] as const).map((name) => {
    const mark = marks[name][line];
    return mark ? { key: mark, mark, label: `Worker ${name}: ${t.marks[mark]}` } : null;
  });

// Named after the line the code gets to: the first one, for a Worker that had
// only run an Activity, or none, when it ends.
function follow({ follow }: Texts["actions"], { line }: CrashFrame) {
  return { label: [follow.end, follow.resume, follow.wait, follow.reminder][line ?? 0] };
}

function actionFor({ actions }: Texts, frames: CrashFrame[], step: number) {
  const { kind, worker, pending } = frames[step];
  if (kind === "ready") return actions.begin;
  if (kind === "idle") return actions.start;
  const next = frames[step + 1];
  if (kind === "saved" || kind === "replay") return follow(actions, next);
  if (worker === "A" && next.kind === "down") return actions.kill;
  if (pending === null) return actions.timer;
  if (kind !== "down") return { label: fill(actions.finish.label, pending) };
  const { label, hint } = actions.timeout;
  return { label, hint: fill(hint, pending) };
}

// The first line of the function and its closing brace do nothing here.
const quiet = () => [0, 4];

// Scenario A: the Worker dies, at the moment the reader chooses.
export function CrashSimulator({
  t,
  code,
  explanation,
}: {
  t: Texts;
  // Lines of repairWorkflow, already highlighted.
  code: ReactNode[];
  explanation: string;
}) {
  return (
    <Simulator
      t={t}
      explanation={explanation}
      scenario={{
        param: "crash",
        histories,
        simulate,
        turn: "down",
        preview: { wait: [2], quote: [1], reminder: [3] },
        quiet,
        actionFor: (frames, step) => actionFor(t, frames, step),
        file: "workflows.ts",
        code: () => code,
        heads: ["A", "B"],
        gutter: (frames, step, line) => notes(t, marksAt(frames, step), line),
        legend: <span>{t.workers}</span>,
      }}
    />
  );
}

// The crash during the wait, as the home page tells it: it starts with Worker A
// on the wait and asks before the kill. When Worker B starts, the 3 days have
// already passed.
const during = simulate("wait");
const shown = [2, 3, 5, 6, 7];
const steps = shown.map((at, index) => ({ ...during[at], asks: index === 0 }));

export function HomeSimulator({
  t,
  code,
  explanation,
  intro,
}: {
  t: Omit<Texts, "stories" | "predictions"> &
    Pick<Dictionary["home"]["simulator"], "stories" | "predictions">;
  code: ReactNode[];
  // The whole simulator, in lesson 0.2.
  explanation: string;
  intro: ReactNode;
}) {
  const { kill, start } = t.actions;
  return (
    <Simulator
      t={t}
      explanation={explanation}
      intro={intro}
      scenario={{
        histories: { home: histories.wait },
        simulate: () => steps,
        turn: "down",
        quiet,
        actionFor: (frames, step) => [kill, start][step] ?? follow(t.actions, frames[step + 1]),
        file: "workflows.ts",
        code: () => code,
        heads: ["A", "B"],
        // The marks of the whole run, so that line 1 shows what Worker A did before.
        gutter: (_, step, line) => notes(t, marksAt(during, shown[step]), line),
        legend: <span>{t.workers}</span>,
      }}
    />
  );
}
