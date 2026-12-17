import { readFileSync } from "node:fs";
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

// Only the Workflow function, one node per line.
const workflow = linesOf("workflows.ts");
export const repairWorkflow = workflow
  .slice(workflow.findIndex((line) => line.startsWith("export")))
  .map((line, index) => <Line key={index} text={line} />);

export function ExampleCode({ file }: { file: keyof typeof files }) {
  const name = file.replace("first-workflow/", "");
  return (
    <figure className={styles.figure}>
      <figcaption>
        <code>{name}</code>
      </figcaption>
      <pre tabIndex={0} aria-label={name}>
        <code>
          {linesOf(file).map((line, index) => (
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
