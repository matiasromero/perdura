import type { Ref } from "react";
import { breakable } from "@/components/code";
import { withUnits } from "@/components/units";
import type { Dictionary } from "@/i18n";
import type { Action, Answer, Prediction, Told } from "./scenario";
import styles from "./simulator.module.css";

type Common = Dictionary["simulator"];

// What every scenario says in its own words.
export type Texts = Omit<
  Common,
  | "moments"
  | "results"
  | "preview"
  | "status"
  | "stories"
  | "predictions"
  | "actions"
  | "events"
  | "pending"
> & {
  moments: Record<string, string>;
  results: Record<string, string>;
  preview: Record<string, string>;
  status: Record<string, string>;
  stories: Record<string, Told[]>;
  predictions: Record<string, Prediction>;
  actions: { again: Record<string, string>; explain: Action };
  events: Record<string, string>;
  pending: Record<string, string>;
};

// What goes in the code font: these names, and what a text has between
// backticks, for a word that is not always code.
const names =
  /(`[^`]+`|quote = 'quote-17'|'(?:quote-17|charge-\d|\d days)'|createQuote|remindCustomer|notifyShop|orderPart|chargeCard|fetch failed|charge-\d|repair-17-charge|npm test|replay\.ts|(?:(?:FAIL|ok) )?repair-1[78](?:\.json)?|price(?: = 120| \+ 15)?|\bapprove\b)/;

// The letter or the number that says which one it is.
const which =
  /(?<=\b(?:Events?|Worker|líneas?|lines?|lección|lesson|[Ii]ntento|[Aa]ttempt|[Cc]ambio|[Cc]hange|salida|code)) (?=(?:[ABC]|\d+)\b)/g;

// How the simulator writes any text: that letter or number stays on the line of its
// name, and each number, on the line of its unit.
export const together = (text: string) => withUnits(text).replace(which, "\u00a0");

// The same, with the names of Activities, and what they send and get, in the code
// font. A command stays in one piece.
export function WithCode({ text }: { text: string }) {
  return text
    .split(names)
    .map((part, index) =>
      index % 2 ? (
        <code key={index} className={part === "npm test" ? styles.command : undefined}>
          {breakable(part.replaceAll("`", ""))}
        </code>
      ) : (
        together(part)
      ),
    );
}

// What a step did: the press, what changed in each place, and why.
export function Story({ did, changed, why }: Told) {
  return (
    <>
      <p className={styles.did}>
        <WithCode text={did} />
      </p>
      <ul>
        {changed.map((line) => {
          const [place] = line.split(": ", 1);
          return (
            <li key={place}>
              <strong>{place}:</strong>
              <WithCode text={line.slice(place.length + 1)} />
            </li>
          );
        })}
      </ul>
      {why && (
        <p>
          <WithCode text={why} />
        </p>
      )}
    </>
  );
}

export function Question({
  ask,
  answers,
  predict,
  ref,
}: Prediction & {
  // Not in the copies that make room: nobody can press them.
  predict?: (answer: Answer) => void;
  ref?: Ref<HTMLFieldSetElement>;
}) {
  return (
    <fieldset ref={ref} tabIndex={-1}>
      <legend>
        <WithCode text={ask} />
      </legend>
      {answers.map((answer) => (
        // The answers come up where the last button was: pressing it twice, by
        // habit, answers nothing.
        <button
          key={answer.say}
          type="button"
          onClick={({ detail }) => detail < 2 && predict!(answer)}
        >
          <WithCode text={answer.say} />
        </button>
      ))}
    </fieldset>
  );
}
