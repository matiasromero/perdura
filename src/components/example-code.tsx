import { readFileSync } from "node:fs";
import type { ComponentProps, ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { Block, CodeLine, CopyButton } from "./code-block";
import { CopyCode } from "./copy-code";
import styles from "./example-code.module.css";

// The lessons show the files that run in examples/, never a copy. `file` is a
// path inside it, read while the pages are built. They are all static, so the
// server never needs examples/, and Turbopack must not trace it, node_modules
// included.
const linesOf = (file: string) =>
  readFileSync(/* turbopackIgnore: true */ `examples/${file}`, "utf8").trimEnd().split("\n");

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
  declarationIn(file, name).map((line, index) => (
    <CodeLine key={index} text={line} colour room={25} />
  ));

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

// A whole file, or only one top-level declaration of it. With the words of its
// button, it can be copied: the page needs CopyCode.
export function ExampleCode({
  file,
  only,
  t,
}: {
  file: string;
  only?: string;
  t?: Dictionary["code"];
}) {
  const name = file.split("/").at(-1);
  const lines = only ? declarationIn(file, only) : linesOf(file);
  return (
    <figure className={styles.figure}>
      <figcaption>
        <code>{name}</code>
        {/* Two listings of one file can stand one under the other: what tells
            them apart is said too, and goes down with its dot. */}
        {only && (
          <>
            {" "}
            <span>
              <span aria-hidden="true">·</span> <code>{only}</code>
            </span>
          </>
        )}
      </figcaption>
      {t && <CopyButton t={t} />}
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

// The code of a page written in Markdown, which the reader can copy.
export const codeComponents = (t: Dictionary["code"]) => ({
  ExampleCode: (props: { file: string; only?: string }) => <ExampleCode t={t} {...props} />,
  pre: ({ children }: { children: ComponentProps<typeof Block>["children"] }) => (
    <Block t={t}>{children}</Block>
  ),
  // Around the whole page.
  wrapper: ({ children }: { children: ReactNode }) => (
    <>
      {children}
      <CopyCode copied={t.copied} />
    </>
  ),
});
