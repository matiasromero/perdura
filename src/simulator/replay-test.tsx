"use client";

import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import {
  changedLine,
  histories,
  saved,
  simulate,
  type Change,
  type ReplayFrame,
} from "./replay-test-model";
import { Simulator } from "./simulator";
import styles from "./simulator.module.css";

type Texts = Omit<Dictionary["simulator"], keyof Dictionary["replayTest"]> &
  Dictionary["replayTest"];

function actionFor({ actions }: Texts, frames: ReplayFrame[], step: number) {
  const { kind, repair } = frames[step];
  if (kind === "ready" || kind === "tested") return actions[kind];
  // By what the code asks for next: its place in the history is not its line.
  if (kind === "replay") {
    const { activity } = frames[step + 1];
    return { label: activity ? fill(actions.follow.step, { activity }) : actions.follow.wait };
  }
  return repair === "repair-17" ? actions.next : actions.finish;
}

// The code of a pull request against two histories that were saved. Scenario E.
export function ReplayTestSimulator({
  t,
  code,
  explanation,
}: {
  t: Texts;
  // Lines of each version of repairWorkflow, already highlighted.
  code: Record<"current" | Change, ReactNode[]>;
  explanation: string;
}) {
  const mark = <span className={styles.changed} />;
  return (
    <Simulator
      t={t}
      explanation={explanation}
      scenario={{
        param: "replay",
        histories,
        history: ({ repair }) => ({ file: `${repair}.json`, events: saved[repair] }),
        simulate,
        turn: "tested",
        sign: mark,
        preview: {
          "order-first": [changedLine["order-first"].from],
          "charge-first": [changedLine["charge-first"].from],
          "higher-price": [changedLine["higher-price"].from],
        },
        // The lines that ask for nothing.
        quiet: () => [0, 1, 2, 7, 8],
        actionFor: (frames, step) => actionFor(t, frames, step),
        file: "workflows.ts",
        code: ({ kind, change }) => {
          const changed = kind !== "ready";
          const { from, to } = changedLine[change];
          return code[changed ? change : "current"].map((line, index) => (
            <>
              {changed && index === to && (
                <span className={styles.changed} role="img" aria-label={t.changed} />
              )}
              {/* One that will say more, in the same place, is already as tall as
                  it will be, however it wraps: the line below must not move. */}
              {!changed && index === to && from === to ? (
                <span className={styles.both}>
                  <span>{line}</span>
                  <span className={styles.room} aria-hidden="true">
                    {code[change][index]}
                  </span>
                </span>
              ) : (
                line
              )}
            </>
          ));
        },
        heads: ["17", "18"],
        gutter: (frames, step, line) =>
          (["repair-17", "repair-18"] as const).map((repair) => {
            const [mark, event] = frames[step].marks[repair][line] ?? [];
            return mark
              ? {
                  key: mark,
                  mark,
                  label: `${repair}: ${t.marks[mark]}, Event`,
                  text: String(event),
                }
              : null;
          }),
        legend: (
          <>
            <span>
              {mark} {t.changed}
            </span>
            <span>{t.repairs}</span>
            <span>
              <code>{"{…}"}</code> {t.closed}
            </span>
          </>
        ),
        variable: "price",
      }}
    />
  );
}
