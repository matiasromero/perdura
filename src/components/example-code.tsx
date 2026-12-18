import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { CodeLine } from "./code-block";
import styles from "./example-code.module.css";

// The lessons show the files that run in examples/, never a copy. `file` is a
// path inside it, read while the pages are built. They are all static, so the
// server never needs examples/, and Turbopack must not trace it, node_modules
// included.
const linesOf = (file: string) =>
  readFileSync(/* turbopackIgnore: true */ `examples/${file}`, "utf8").trimEnd().split("\n");

const token = /(\b(?:import|type|from|const|export|async|function|await|typeof)\b)|('[^']*')/;

function Line({ text }: { text: string }) {
  // Two capture groups: every third part is a keyword, and the next one a string.
  return text.split(token).map((part, index) => {
    if (index % 3 === 1 && part) return <b key={index}>{part}</b>;
    if (index % 3 === 2 && part) return <i key={index}>{part}</i>;
    return part;
  });
}

// The lines of one top-level declaration of a file: from where it starts to its
// closing line at column 0, or to that same line. Any name of a destructuring
// finds it.
function declarationIn(file: string, name: string) {
  const lines = linesOf(file);
  const declares = new RegExp(
    `^(export )?(async )?(function|class|interface|type|const) ({[^}]*\\b)?${name}\\b`,
  );
  const start = lines.findIndex((line) => declares.test(line));
  // Stryker disable next-line all: only a lesson that does not build has this.
  if (start < 0) throw new Error(`examples/${file} has no top-level declaration of ${name}.`);
  // The next line at column 0 that does not close it, or the end of the file.
  const end = [...lines, "."].findIndex((line, index) => index > start && /^[^\s)\]}]/.test(line));
  return lines.slice(start, end).join("\n").trimEnd().split("\n");
}

// The Workflow of a simulator, or another function it shows, one node per line.
const linesFor = (file: string, name = "repairWorkflow") =>
  declarationIn(file, name).map((line, index) => <Line key={index} text={line} />);

export const repairWorkflow = linesFor("typescript/src/workflows.ts");

// The same one, and the changes the reader can deploy.
export const repairVersions = {
  current: linesFor("replay-and-determinism/workflows.ts"),
  reorder: linesFor("replay-and-determinism/changes/reorder.ts"),
  "longer-wait": linesFor("replay-and-determinism/changes/longer-wait.ts"),
  "new-step": linesFor("replay-and-determinism/changes/new-step.ts"),
};

// The Activity that charges a repair, without and with an idempotency key.
export const chargeVersions = {
  plain: linesFor("idempotency/activities.ts", "chargeCard"),
  keyed: linesFor("idempotency/changes/with-key.ts", "chargeCard"),
};

// Two listings to read one against the other.
export function Compare({ children }: { children: ReactNode }) {
  return (
    <div className={styles.compare} data-wide="">
      {children}
    </div>
  );
}

// A whole file, or only one top-level declaration of it.
export function ExampleCode({ file, only }: { file: string; only?: string }) {
  const name = file.split("/").at(-1);
  const lines = only ? declarationIn(file, only) : linesOf(file);
  return (
    <figure className={styles.figure}>
      <figcaption>
        <code>{name}</code>
      </figcaption>
      <pre aria-label={name}>
        <code>
          {lines.map((line, index) => (
            <CodeLine key={index} text={line} colour>
              {"\n"}
            </CodeLine>
          ))}
        </code>
      </pre>
    </figure>
  );
}
