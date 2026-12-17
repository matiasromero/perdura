import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import styles from "./example-code.module.css";

// The lessons show the files that run in examples/, never a copy.
const files = {
  "client.ts": readFileSync("examples/typescript/src/client.ts", "utf8"),
  "worker.ts": readFileSync("examples/typescript/src/worker.ts", "utf8"),
  "workflows.ts": readFileSync("examples/typescript/src/workflows.ts", "utf8"),
  "first-workflow/activities.ts": readFileSync("examples/first-workflow/activities.ts", "utf8"),
  "first-workflow/client.ts": readFileSync("examples/first-workflow/client.ts", "utf8"),
  "first-workflow/worker.ts": readFileSync("examples/first-workflow/worker.ts", "utf8"),
  "first-workflow/workflows.ts": readFileSync("examples/first-workflow/workflows.ts", "utf8"),
  "read-an-event-history/workflows.ts": readFileSync("examples/read-an-event-history/workflows.ts", "utf8"),
  "replay-and-determinism/workflows.ts": readFileSync("examples/replay-and-determinism/workflows.ts", "utf8"),
  "replay-and-determinism/longer-wait.ts": readFileSync("examples/replay-and-determinism/changes/longer-wait.ts", "utf8"),
  "replay-and-determinism/new-step.ts": readFileSync("examples/replay-and-determinism/changes/new-step.ts", "utf8"),
  "replay-and-determinism/reorder.ts": readFileSync("examples/replay-and-determinism/changes/reorder.ts", "utf8"),
  "workflows-and-activities/activities.ts": readFileSync("examples/workflows-and-activities/activities.ts", "utf8"),
  "workflows-and-activities/workflows.ts": readFileSync("examples/workflows-and-activities/workflows.ts", "utf8"),
};

const linesOf = (file: keyof typeof files) => files[file].trimEnd().split("\n");

const token = /(\b(?:import|type|from|const|export|async|function|await|typeof)\b)|('[^']*')/;

function Line({ text }: { text: string }) {
  // Two capture groups: every third part is a keyword, and the next one a string.
  return text.split(token).map((part, index) => {
    if (index % 3 === 1 && part) return <b key={index}>{part}</b>;
    if (index % 3 === 2 && part) return <i key={index}>{part}</i>;
    return part;
  });
}

// The lines of one function of a file.
function functionIn(file: keyof typeof files, name: string) {
  const lines = linesOf(file);
  const start = lines.findIndex((line) => line.startsWith(`export async function ${name}(`));
  return lines.slice(start, lines.indexOf("}", start) + 1);
}

// The Workflow of a simulator, one node per line.
const linesFor = (file: keyof typeof files) =>
  functionIn(file, "repairWorkflow").map((line, index) => <Line key={index} text={line} />);

export const repairWorkflow = linesFor("workflows.ts");

// The same one, and the changes the reader can deploy.
export const repairVersions = {
  current: linesFor("replay-and-determinism/workflows.ts"),
  reorder: linesFor("replay-and-determinism/reorder.ts"),
  "longer-wait": linesFor("replay-and-determinism/longer-wait.ts"),
  "new-step": linesFor("replay-and-determinism/new-step.ts"),
};

// Two listings to read one against the other.
export function Compare({ children }: { children: ReactNode }) {
  return (
    <div className={styles.compare} data-wide="">
      {children}
    </div>
  );
}

// A whole file, or only one function of it.
export function ExampleCode({ file, only }: { file: keyof typeof files; only?: string }) {
  const name = file.split("/").at(-1);
  const lines = only ? functionIn(file, only) : linesOf(file);
  return (
    <figure className={styles.figure}>
      <figcaption>
        <code>{name}</code>
      </figcaption>
      <pre tabIndex={0} aria-label={name}>
        <code>
          {lines.map((line, index) => (
            <span key={index}>
              <Line text={line} />
              {"\n"}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
