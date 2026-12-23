import { readFileSync } from "node:fs";
import type { ComponentProps, ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n/fill";
import { breakable } from "./code";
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

// The Workflow that undoes its steps when one fails, each written down before it
// runs or after. What it does when undoing one fails too is the same in both:
// it goes on one line, whose "…" the simulator explains.
const sagaLines = (name: string) =>
  declarationIn("saga/workflows.ts", name)
    .join("\n")
    .replace(/( +)try {\n +(await compensate.+)\n\1} catch[^]+?\n\1}/, "$1try { $2 } …")
    .split("\n")
    .map((line, index) => <CodeLine key={index} text={line} colour room={25} />);
export const sagaVersions = {
  before: sagaLines("repairWorkflow"),
  after: sagaLines("registerAfterWorkflow"),
};

// The Activity that charges a repair, without and with an idempotency key.
export const chargeVersions = {
  plain: linesFor("idempotency/activities.ts", "chargeCard"),
  keyed: linesFor("idempotency/changes/with-key.ts", "chargeCard"),
};

// The Workflow that a replay tests, with what the two blocks inside it hold left
// out, as an editor closes them: no change touches it. Two columns with a number
// each leave the code less room. The line that one of the changes makes longer
// breaks where the longer one does, so that all of them are as tall.
const closedFor = (file: string) =>
  declarationIn(file, "repairWorkflow")
    .join("\n")
    .replace(/\{\n.*\n {2}\}/g, "{…}")
    .split("\n")
    .map((line, index) => (
      <CodeLine key={index} text={line} colour room={22}>
        {line.endsWith(" price);") && <span className={styles.longer} />}
      </CodeLine>
    ));

export const testedVersions = {
  current: closedFor("replay-in-ci/workflows.ts"),
  "order-first": closedFor("replay-in-ci/changes/order-first.ts"),
  "charge-first": closedFor("replay-in-ci/changes/charge-first.ts"),
  "higher-price": closedFor("replay-in-ci/changes/higher-price.ts"),
};

// Two listings to read one against the other.
export function Compare({ children }: { children: ReactNode }) {
  return (
    <div className={styles.compare} data-wide="">
      {children}
    </div>
  );
}

// Where the one line that has a text is. The file can change: when no line has
// it any more, or two do, the build stops.
function lineWith(text: string, lines: string[], file: string) {
  const at = lines.flatMap((line, index) => (line.includes(text) ? index : []));
  // Stryker disable next-line all: only a lesson that does not build has this.
  if (at.length !== 1) throw new Error(`examples/${file}: ${at.length} lines have "${text}".`);
  return at[0];
}

type Mark = "added" | "moved" | "changed" | "removed";
type Listing = { file: string; only?: string; from?: string } & {
  [mark in Mark]?: string | string[];
};

// A whole file, only one top-level declaration of it, or the file from one of
// its lines. That line, and each one a mark points out, goes by a text that no
// other line has. With the words of the site it has its marks and can be
// copied: the page needs CopyCode.
export function ExampleCode({
  file,
  only,
  from,
  t,
  ...marks
}: Listing & { t?: Dictionary["code"] }) {
  const name = file.split("/").at(-1);
  const all = linesOf(file);
  const start = from ? lineWith(from, all, file) : 0;
  const lines = only ? declarationIn(file, only) : all.slice(start);
  const part = only ? <code>{breakable(only)}</code> : from && t && fill(t.from, { line: start + 1 });
  const marked = new Map(
    Object.entries(marks).flatMap(([mark, texts]) =>
      [texts].flat().map((text) => [lineWith(text, lines, file), mark as Mark]),
    ),
  );
  return (
    <figure className={styles.figure}>
      <figcaption>
        <code>{name}</code>
        {/* Two listings of one file can stand one under the other: what tells
            them apart is said too, and goes down with its dot. */}
        {part && (
          <>
            {" "}
            <span>
              <span aria-hidden="true">·</span> {part}
            </span>
          </>
        )}
      </figcaption>
      {t && <CopyButton t={t} />}
      <pre>
        <code>
          {lines.map((line, index) => {
            const mark = marked.get(index);
            return (
              <CodeLine key={index} text={line} colour>
                {/* Where a comment would be, but no text: the code is that of the
                    file. It may go down after any character, an opening bracket too. */}
                {t && mark && (
                  <>
                    <wbr />
                    <span className={styles.mark} role="img" aria-label={t[mark]} />
                  </>
                )}
                {"\n"}
              </CodeLine>
            );
          })}
        </code>
      </pre>
    </figure>
  );
}

// The code of a page written in Markdown, which the reader can copy.
export const codeComponents = (t: Dictionary["code"]) => ({
  ExampleCode: (props: Listing) => <ExampleCode t={t} {...props} />,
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
