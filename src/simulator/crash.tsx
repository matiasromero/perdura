"use client";

import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { histories, marksAt, simulate, type CrashFrame } from "./crash-model";
import { Simulator } from "./simulator";

type Texts = Dictionary["simulator"];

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
        gutter: (frames, step, line) =>
          (["A", "B"] as const).map((name) => {
            const mark = marksAt(frames, step)[name][line];
            return mark ? { key: mark, mark, label: `Worker ${name}: ${t.marks[mark]}` } : null;
          }),
      }}
    />
  );
}
