"use client";

import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import {
  failing,
  histories,
  moved,
  simulate,
  type Failure,
  type Outside,
  type SagaFrame,
} from "./saga-model";
import { MarkIcon, Simulator } from "./simulator";
import styles from "./simulator.module.css";

type Texts = Omit<Dictionary["simulator"], keyof Dictionary["saga"]> & Dictionary["saga"];

function actionFor({ actions }: Texts, frames: SagaFrame[], step: number) {
  const { kind, pending } = frames[step];
  const { [step + 1]: next } = frames;
  if (next.kind === "failed") return next.pending ? actions.cut : actions.decline;
  if (kind === "running" || kind === "undoing")
    return { label: fill(actions.finish.label, pending!) };
  if (next.kind === "exhausted") return actions.retry;
  if (kind === "failed" || kind === "exhausted") return actions.catch;
  return kind === "ready" ? actions.begin : actions.end;
}

// How far each compensation got, if it is in the list.
function stateOf({ kind, undo, undone }: SagaFrame, name: string) {
  const index = undo?.indexOf(name) ?? -1;
  if (index < 0) return undefined;
  if (index < undone) return "ran";
  return kind === "undoing" && index === undone ? "now" : "noted";
}

// The list of the code, in the memory of the Worker. The code walks it and
// takes nothing out: what ran is crossed out.
function Undo({ t, frame, before }: { t: Texts; frame: SagaFrame; before?: SagaFrame }) {
  const { undo, reversed } = frame;
  if (!undo?.length)
    return (
      <>
        {undo ? (
          <>
            <code>undo</code>{" "}
            <span data-fresh={!before?.undo || undefined}>{t.list.empty}</span>
          </>
        ) : (
          t.nothing
        )}
        <span className={styles.undo} />
      </>
    );
  // A list of one is the same from either end.
  const turned = reversed && undo.length > 1;
  const now = (turned && !before?.reversed) || undefined;
  return (
    <>
      <code>undo</code>{" "}
      {turned && <span data-fresh={now}>{t.list.reversed}</span>}
      <span className={styles.undo} role="list" data-turned={now}>
        {undo.map((name) => {
          const state = stateOf(frame, name)!;
          const was = before && stateOf(before, name);
          return (
            <span key={name} role="listitem" data-state={state}>
              {state === "noted" ? <i /> : <MarkIcon mark={state} />}
              <code data-fresh={!was || undefined}>{name}</code>{" "}
              <span data-fresh={(was && was !== state) || undefined}>{t.list[state]}</span>
            </span>
          );
        })}
      </span>
    </>
  );
}

// What somebody has to let go of.
const held = ["reserved", "booked"];

// What each system has, whatever the code believes.
function World({
  t: { world, fresh: words },
  frame,
  before = frame,
}: {
  t: Texts;
  frame: SagaFrame;
  before?: SagaFrame;
}) {
  return (
    <div className={styles.world} role="group" aria-label={world.title}>
      <p>
        <strong>{world.title}</strong> {world.note}
      </p>
      <ul>
        {(Object.keys(world.systems) as (keyof Outside)[]).map((system) => {
          const state = frame.outside[system];
          const fresh = state !== before.outside[system];
          return (
            <li key={system}>
              <strong>{world.systems[system]}</strong>
              <span data-fresh={fresh || undefined} data-held={held.includes(state)}>
                {(world.states[system] as Record<string, string>)[state]}
              </span>
              {fresh && <strong className={styles.new}>{words.updated}</strong>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// A step fails, and the code undoes the others. Scenario E.
export function SagaSimulator({
  t,
  code,
  explanation,
}: {
  t: Texts;
  // Lines of the two versions of the Workflow, already highlighted: each step
  // written down before it runs, or after.
  code: Record<"before" | "after", ReactNode[]>;
  explanation: string;
}) {
  return (
    <Simulator<Failure, SagaFrame>
      t={t}
      explanation={explanation}
      scenario={{
        param: "undo",
        histories,
        simulate,
        turn: "failed",
        preview: Object.fromEntries(
          Object.entries(failing).map(([failure, line]) => [failure, [line]]),
        ) as Record<Failure, number[]>,
        // What is around the steps, and those the code never gets to.
        quiet: (failure) => [
          ...[0, 1, 13, 15, 16],
          ...(failure === "card-declined" ? [] : [5, 6, 7, 8]),
        ],
        actionFor: (frames, step) => actionFor(t, frames, step),
        file: "workflows.ts",
        code: ({ writes }) =>
          code[writes].map((line, index) => (
            <>
              {writes === "after" && moved.includes(index) && (
                <span className={styles.changed} role="img" aria-label={t.changed} />
              )}
              {line}
            </>
          )),
        heads: ["", "Event"],
        gutter: (frames, step, line) => {
          const [mark, event] = frames[step].marks[line] ?? [];
          return mark
            ? [
                // The loop runs the same line again, for another Event.
                {
                  key: `${mark} ${event}`,
                  mark,
                  label: (event ? `${fill(t.column, { id: event })}: ` : "") + t.marks[mark],
                },
                event ? { key: "event", text: String(event) } : null,
              ]
            : [null, null];
        },
        legend: (
          <>
            <span>{t.joined}</span>
            <span data-changed="">
              <span className={styles.changed} /> {t.changed}
            </span>
          </>
        ),
        memory: (frame, before) => <Undo t={t} frame={frame} before={before} />,
        world: (frame, before) => <World t={t} frame={frame} before={before} />,
      }}
    />
  );
}
