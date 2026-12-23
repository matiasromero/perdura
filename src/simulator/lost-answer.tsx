"use client";

import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { histories, keyLines, requestLine, simulate, type LossFrame } from "./lost-answer-model";
import { Simulator } from "./simulator";
import styles from "./simulator.module.css";

type Texts = Omit<Dictionary["simulator"], keyof Dictionary["lostAnswer"]> &
  Dictionary["lostAnswer"];

function actionFor(t: Texts, frames: LossFrame[], step: number) {
  const { kind, where } = frames[step];
  const { running, ...actions } = t.actions;
  if (kind === "running") return { label: running.label, hint: running[where] };
  return actions[kind as "ready" | "cut" | "retry" | "answered"];
}

// Another company's system, that the Worker reaches through the network.
function Payments({
  t,
  frame,
  before = frame,
  moving,
}: {
  t: Texts;
  frame: LossFrame;
  before?: LossFrame;
  moving: boolean;
}) {
  const { world } = t;
  const total = frame.charges.reduce((sum, { amount }) => sum + amount, 0);
  return (
    <div className={styles.world} role="group" aria-label={world.title}>
      <p>
        <strong>{world.title}</strong> {world.note}
      </p>
      {frame.charges.length ? (
        <ul aria-label={world.charges}>
          {frame.charges.map(({ id, amount, key }, index) => {
            const fresh = index >= before.charges.length;
            return (
              <li key={id} data-new={(moving && fresh) || undefined}>
                <code>{id}</code> <span>{amount}&nbsp;USD</span>
                {fresh && <strong className={styles.new}>{t.fresh.new}</strong>}
                {key && (
                  <span>
                    {world.key} <code>{key}</code>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p>{world.empty}</p>
      )}
      <p>{fill(world.total, { total })}</p>
    </div>
  );
}

// The answer of a charge gets lost. Scenario D.
export function LostAnswerSimulator({
  t,
  code,
  explanation,
}: {
  t: Texts;
  // Lines of chargeCard, already highlighted, without and with the key.
  code: Record<"plain" | "keyed", ReactNode[]>;
  explanation: string;
}) {
  return (
    <Simulator
      t={t}
      explanation={explanation}
      scenario={{
        param: "cut",
        histories,
        simulate,
        turn: "cut",
        preview: {
          "lost-answer": [requestLine.plain],
          "lost-request": [requestLine.plain],
          "with-key": [requestLine.keyed],
        },
        // The function's first line, what it does with the answer, and the place
        // of the lines that only the key has.
        quiet: (loss) => (loss === "with-key" ? [0, 7, 8, 9] : [0, 5, 6, 7, 8, 9]),
        actionFor: (frames, step) => actionFor(t, frames, step),
        file: "activities.ts",
        // Always as tall, however lines wrap: the line below must not move. So,
        // without the key, its lines are there and cannot be seen.
        code: ({ keyed }) =>
          keyed
            ? code.keyed.map((line, index) => (
                <>
                  {keyLines.includes(index) && (
                    <span className={styles.changed} role="img" aria-label={t.changed} />
                  )}
                  {line}
                </>
              ))
            : [
                ...code.plain,
                ...keyLines.map((index) => (
                  <span key={index} className={styles.room} aria-hidden="true">
                    {code.keyed[index]}
                  </span>
                )),
              ],
        heads: ["1", "2"],
        gutter: (frames, step, line) =>
          [0, 1].map((index) => {
            const { request, tries } = frames[step];
            const mark = line === request && tries[index];
            return mark
              ? {
                  key: mark,
                  mark,
                  label: `${fill(t.column, { attempt: index + 1 })}: ${t.marks[mark]}`,
                }
              : null;
          }),
        // The value comes from the line that sends the request.
        source: ({ request }) => request,
        legend: (
          <>
            <span>{t.attempts}</span>
            <span data-changed="">
              <span className={styles.changed} /> {t.changed}
            </span>
          </>
        ),
        memory: ({ got }, before) =>
          got ? <code data-fresh={got !== before?.got || undefined}>{got}</code> : t.nothing,
        world: (frame, before, moving) => (
          <Payments t={t} frame={frame} before={before} moving={moving} />
        ),
      }}
    />
  );
}
