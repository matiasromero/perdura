"use client";

import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import {
  changedLines,
  histories,
  simulate,
  type Change,
  type ChangeFrame,
} from "./change-model";
import { Simulator } from "./simulator";
import styles from "./simulator.module.css";

type Texts = Omit<Dictionary["simulator"], keyof Dictionary["change"]> & Dictionary["change"];

function actionFor({ actions }: Texts, frames: ChangeFrame[], step: number) {
  const { kind, pending } = frames[step];
  if (kind === "running") return { label: fill(actions.finish.label, pending!) };
  // Named after what the code gets to. After the first line, only the wait was saved.
  if (kind === "replay") {
    return { label: actions.follow[frames[step + 1].kind === "replay" ? "wait" : "reminder"] };
  }
  return actions[kind as "ready" | "deployed" | "mismatch" | "failed"];
}

// The code changes while a repair is open. Scenario C.
export function ChangeSimulator({
  t,
  code,
  explanation,
}: {
  t: Texts;
  // Lines of each version of repairWorkflow, already highlighted.
  code: Record<"current" | Change, ReactNode[]>;
  explanation: string;
}) {
  const longest = Math.max(...Object.values(code).map((lines) => lines.length));
  const mark = <span className={styles.changed} />;
  return (
    <Simulator
      t={t}
      explanation={explanation}
      scenario={{
        param: "change",
        histories,
        simulate,
        turn: "deployed",
        sign: mark,
        preview: changedLines,
        // The first line of the function and its closing brace. The new step goes
        // where the brace was.
        quiet: (change) => (change === "new-step" ? [0, 5] : [0, 4, 5]),
        actionFor: (frames, step) => actionFor(t, frames, step),
        file: "workflows.ts",
        // Always as tall: the line below must not move.
        code: (frame) =>
          Array.from({ length: longest }, (_, index) => {
            const changed = frame.code !== "current" && changedLines[frame.code].includes(index);
            // The one change that takes the place of what was there.
            const was = changed && frame.code === "longer-wait";
            return (
              <>
                {changed && (
                  <span
                    className={styles.changed}
                    role="img"
                    aria-label={was ? `${t.changed}, ${t.was}` : t.changed}
                  />
                )}
                {code[frame.code][index]}
                {was && <span className={styles.was} data-word={t.was} />}
              </>
            );
          }),
        heads: ["", "Event"],
        gutter: (frames, step, line) => {
          const { worker, marks } = frames[step];
          const [name, event] = marks[line] ?? [];
          return name
            ? [
                {
                  key: `${worker} ${name}`,
                  mark: name,
                  label: `Worker ${worker}: ${t.marks[name]}`,
                },
                { key: "event", text: String(event) },
              ]
            : [null, null];
        },
        legend: (
          <span>
            {mark} {t.changed}
          </span>
        ),
      }}
    />
  );
}
