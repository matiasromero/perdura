import { readFileSync } from "node:fs";
import styles from "./workflow-code.module.css";

// The lessons show the file that runs in examples/, never a copy.
const source = readFileSync("examples/typescript/src/workflows.ts", "utf8").trimEnd();

const lines = source.split("\n");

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
export const repairWorkflow = lines
  .slice(lines.findIndex((line) => line.startsWith("export")))
  .map((line, index) => <Line key={index} text={line} />);

export function WorkflowCode() {
  return (
    <figure className={styles.figure}>
      <figcaption>
        <code>workflows.ts</code>
      </figcaption>
      <pre tabIndex={0} aria-label="workflows.ts">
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
