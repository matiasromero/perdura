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

function actionFor(t: Texts, frames: CrashFrame[], step: number) {
  const { kind, worker, pending } = frames[step];
  const { follow, ...actions } = t.actions;
  if (kind === "ready") return actions.begin;
  if (kind === "idle") return actions.start;
  const next = frames[step + 1].kind;
  if (kind === "saved" || kind === "replay") {
    // Replay and new work must not look the same.
    const hint = next === "replay" ? follow.saved : next === "done" ? follow.end : follow.fresh;
    return { label: follow.label, hint };
  }
  if (worker === "A" && next === "down") return actions.kill;
  if (pending === null) return actions.timer;
  const { label, hint } = kind === "down" ? actions.timeout : actions.finish;
  return { label: fill(label, pending), hint: fill(hint, pending) };
}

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
        actionFor: (frames, step) => actionFor(t, frames, step),
        file: "workflows.ts",
        code: () => code,
        heads: ["A", "B"],
        gutter: (frames, step, line) => notes(t, marksAt(frames, step), line),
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
  t: Omit<Texts, "stories"> & { stories: { home: string[] } };
  code: ReactNode[];
  // The whole simulator, in lesson 0.2.
  explanation: string;
  intro: ReactNode;
}) {
  const { kill, start, follow } = t.actions;
  return (
    <Simulator
      t={t}
      explanation={explanation}
      intro={intro}
      scenario={{
        histories: { home: histories.wait },
        simulate: () => steps,
        actionFor: (frames, step) =>
          [kill, start][step] ?? {
            label: follow.label,
            hint: frames[step + 1].kind === "replay" ? follow.saved : follow.fresh,
          },
        file: "workflows.ts",
        code: () => code,
        heads: ["A", "B"],
        // The marks of the whole run, so that line 1 shows what Worker A did before.
        gutter: (_, step, line) => notes(t, marksAt(during, shown[step]), line),
      }}
    />
  );
}
