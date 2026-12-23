import type { CSSProperties, ReactElement, ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import { breakable, fits, part, units } from "./code";
import styles from "./code-block.module.css";

// What a listing colours: some keywords, and strings in single quotes. Not in a
// comment, whose words are not code: it is found first, and left as it is.
const colours =
  /(?:^|\s)(?:#|\/\/) .*|\b(import|type|from|const|export|async|function|await|typeof)\b|('[^']*')/g;

// A string of at most 20 characters, quotes included, never breaks: '10 seconds'
// keeps its number with its unit. One in double quotes is a string too, after
// the others, so that one in single quotes inside it is still found.
const strings = /'[^']*'|`[^`]*`/g;
const doubleQuoted = /"[^"]*"/g;
const short = (string: string) => (string.length > 20 ? string : "0".repeat(string.length));
// A keyword goes down with what follows it.
const keywords = "await|return|const|new|export|async|function|import|from|typeof|type";
// A piece that is only a keyword, and the end of one that a piece starts with.
// The space after a keyword starts the next piece: Chrome never breaks after a
// space that cannot wrap.
const lone = new RegExp(`^ ?(?:${keywords})$`);
const after = new RegExp(`(?<=^(?:${keywords}))(?= )`);
// Where a line breaks: at a space (captured), but not in its indentation, nor
// right after a keyword (not the end of a name, as in --task-queue-type), nor
// before a closing bracket or the last few characters of the line, which would
// stand alone below, nor between a number and its unit, as in 10 seconds ago.
// And only when a run between two spaces is longer than the line: after a
// keyword that starts the run, after an opening bracket that does not start a
// value in a template, a comma, a semicolon, a colon or an equals sign (not
// before a closing bracket), and before a dot, a slash or a hyphen that starts
// a name. A keyword inside a run, as in push(await f(, stays with what follows
// it.
const breaks = new RegExp(
  `((?<=\\S)(?<!(?<![\\w$.-])(?:${keywords})) +(?! |[)\\]}]|.{1,4}$|(?<=\\d +)(?:${units})\\b))|(?<=(?:^|\\s)(?:${keywords}))(?= )|(?<=[([<,;:]|(?<!\\$)\\{|=(?![=>]))(?=[^\\s)\\]}>])|(?<=[\\w)\\]>])(?=[-./][A-Za-z])`,
);

// The pieces of a line, where each starts and ends, and whether it is a space
// where the line may break. A piece breaks between the parts of its names, as
// inline code does, only when it would not fit whole on the line below in the
// narrowest box that shows it: else the line would break inside a name when it
// could break before it. And the longest of what may go down, whole.
function piecesOf(line: string, room: number) {
  const indent = line.length - line.trimStart().length;
  // What a line below holds, at the least it is indented. The first piece fits
  // whole on the first line when it is no longer than that: then where else it
  // might break makes no difference.
  const most = room - indent - 1;
  // A piece that would not fit whole on a line below breaks after the keyword
  // it starts with, and then, if it must, between the parts of its names.
  const fit = (piece: string): string[] =>
    // Stryker disable next-line EqualityOperator: no piece of the site is as long as the room left for it, so >= changes no page. The comment turns off <= too, which the tests detect: here and below, one comparison cannot be turned off without the other.
    piece.length > most ? piece.split(part).flatMap((name) => name.match(fits)!) : [piece];
  const pieces = line
    .replace(strings, short)
    .replace(doubleQuoted, short)
    .split(breaks)
    .filter(Boolean)
    .flatMap((piece) =>
      // Stryker disable next-line EqualityOperator: no piece of the site as long as the room left for it starts with a keyword, so it stays whole either way and >= changes no page.
      piece.length > most ? piece.split(after).flatMap(fit) : [piece],
    )
    // A keyword goes down with the piece after it. When the two would not fit
    // on a line below, and the line may break at a space before the keyword,
    // it may break at the space after it too: else it would break before the
    // keyword and again after it, which would stand alone. One that follows
    // no such space stays on the line above anyway.
    .flatMap((piece, index, all) =>
      lone.test(all[index - 1]) &&
      all[index - 2]?.trim() === "" &&
      // Stryker disable next-line EqualityOperator: no keyword of the site after a space where the line may break is, with the piece after it, exactly as long as a line below holds.
      all[index - 1].length + piece.length > most
        ? [" ", piece.slice(1)]
        : [piece],
    );
  // The first space where the line may break is none when the rest of the
  // line after it would not fit on a line below, three characters further in,
  // and what is before the space and the rest up to the first opening
  // parenthesis that ends a piece, where the line may break, fit on the first
  // line: the rest starts there, and breaks after the parenthesis, or later,
  // as a call is broken by hand.
  const at = pieces.findIndex((piece) => !piece.trim());
  const run = pieces.slice(at + 1);
  const call = run.findIndex((piece) => piece.endsWith("("));
  if (
    pieces[at] === " " &&
    // Stryker disable next-line EqualityOperator: the one line of the site whose rest is exactly as long as a line below holds, "  if (device === 'tablet') {", is no longer than the room, and never breaks.
    run.join("").length > room - indent - 3 &&
    call >= 0 &&
    pieces.slice(0, at + call + 2).join("").length <= room
  )
    pieces.splice(at, 2, ` ${run[0]}`);
  // The longest of what goes down whole: a piece, or a keyword with the piece
  // after it. The first piece never starts a line below; an empty line has none.
  const longest = Math.max(
    0,
    ...pieces.map((piece, index) =>
      // A keyword counts with its piece only after a space where the line may
      // break: one after another keyword stays on the line above.
      index
        ? pieces.slice(index, index + (lone.test(piece) && !pieces[index - 1].trim() ? 2 : 1)).join("")
            .length
        : 0,
    ),
  );
  let end = 0;
  return {
    indent,
    longest,
    pieces: pieces.map((piece) => ({ from: end, to: (end += piece.length), space: !piece.trim() })),
  };
}

// One line of a block of code, in its own box. A line that does not fit goes on
// below, further in than it starts. What breaks only between its pieces is a
// span, and a long string holds its pieces, so that it is still one string.
// Nothing is added to the text: it is copied and read aloud as it is.
// `room` is the narrowest the box gets, in characters: measured at 320px, 28.7
// in a page and 25 in the code of a simulator, beside its marks.
export function CodeLine({
  text,
  colour = false,
  room = 28,
  children,
}: {
  text: string;
  colour?: boolean;
  room?: number;
  children?: ReactNode;
}) {
  const { indent, pieces, longest } = piecesOf(text, room);
  const marks = [...text.matchAll(colours)]
    .filter(({ 1: keyword, 2: string }) => colour && (keyword || string))
    .map(({ 0: found, 1: keyword, index }) => ({
      from: index,
      to: index + found.length,
      Tag: keyword ? ("b" as const) : ("i" as const),
    }));
  // The text from one place to another, coloured.
  const coloured = (from: number, to: number) => {
    const nodes: ReactNode[] = [];
    for (const { from: start, to: end, Tag } of marks.filter(
      (mark) => mark.from >= from && mark.to <= to,
    )) {
      nodes.push(text.slice(from, start), <Tag key={start}>{text.slice(start, end)}</Tag>);
      from = end;
    }
    return [...nodes, text.slice(from, to)];
  };

  const nodes: ReactNode[] = [];
  for (let index = 0; index < pieces.length; index++) {
    const { from, to, space } = pieces[index];
    // A string that goes on past this piece holds the next ones, and the piece
    // that holds it, what is glued to it on either side.
    const string = marks.find((mark) => mark.from < to && mark.to > to);
    // A piece that starts with a space, as what follows a keyword does, holds
    // it in a span of its own, where it collapses and is no place to break:
    // when the line must break before the piece, the row below starts with
    // what follows the space, where the others start.
    const head = index > 0 && text[from] === " " ? [<span key={from}> </span>] : [];
    if (!string) {
      nodes.push(
        space ? (
          text.slice(from, to)
        ) : (
          <span key={from}>{[...head, ...coloured(from + head.length, to)]}</span>
        ),
      );
      continue;
    }
    // Stryker disable next-line EqualityOperator: on the site what follows a long string is always glued to it, so no piece ends where one does.
    const last = pieces.findIndex((piece) => piece.to >= string.to);
    nodes.push(
      <span key={from}>
        {[...head, ...coloured(from + head.length, string.from)]}
        <i>
          {/* Chrome breaks after the end of what may break: its last piece is
              outside, so nothing glued after the string goes down alone. */}
          <span className={styles.string}>
            {pieces.slice(index, last).map((piece) => {
              const inside = text.slice(Math.max(piece.from, string.from), piece.to);
              return piece.space ? inside : <span key={piece.from}>{inside}</span>;
            })}
          </span>
          {text.slice(pieces[last].from, string.to)}
        </i>
        {coloured(string.to, pieces[last].to)}
      </span>,
    );
    index = last;
  }
  return (
    <span
      className={styles.line}
      style={{ "--indent": indent, "--longest": longest } as CSSProperties}
    >
      {nodes}
      {children}
    </span>
  );
}

// The lines of a block written in Markdown, each one its own.
export const lines = (code: string) =>
  code
    .slice(0, -1)
    .split("\n")
    .map((line, index) => (
      <CodeLine key={index} text={line}>
        {"\n"}
      </CodeLine>
    ));

// What copies a block: CopyCode, one for the whole page, hears it. It holds the
// two words, and CSS shows one, so its width never changes. CopyCode says that
// the code was copied: a panel around the button, which says what changes in
// it, is not to say it again.
export const CopyButton = ({ t }: { t: Dictionary["code"] }) => (
  <button type="button" className={styles.copy} data-copy="" aria-live="off" data-pagefind-ignore="">
    <span>{t.copy}</span>
    <span>{t.copied}</span>
  </button>
);

// A block written in Markdown. What a program printed, in the language `text`,
// is there to be read: nobody runs it.
export const Block = ({
  t,
  children,
}: {
  t: Dictionary["code"];
  children: ReactElement<{ className?: string }>;
}) =>
  children.props.className === "language-text" ? (
    <pre className={styles.block}>{children}</pre>
  ) : (
    <div className={styles.block}>
      <CopyButton t={t} />
      <pre>{children}</pre>
    </div>
  );

// Code in the Markdown of a lesson or a reference page. A block has a
// language, and each of its lines is its own.
export const code = ({ className, children }: { className?: string; children: string }) => (
  <code className={className}>{className ? lines(children) : breakable(children)}</code>
);
