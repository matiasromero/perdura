import styles from "./code.module.css";

// The parts of a name. A capital after a lower-case letter starts one, and so
// does a hyphen, a dot or a slash after a letter, a digit, an underscore or a
// closing bracket; a dot or a slash only before a letter, so that 1.0 is one
// part and no line begins with a lone dot or slash. A line breaks before the
// separator, as a method call or an address is broken in print, and never
// after it, where some browsers break by themselves. An underscore, an equals
// sign, a colon or a comma ends a part, but not a colon after a digit: a time
// such as 05:00:00 is one piece.
export const part = /(?<=[a-z])(?=[A-Z])|(?<=[\w>)\]])(?=-|[./][A-Za-z])|(?<=[_=,]|(?<!\d):)/;

// A part is never cut, so none may be longer than the narrowest line that
// holds code. Measured: 20.9 characters in a history, a list or a paragraph at
// 320px, and 12.1 in a box of a drawing from 641px on, which holds only short
// names. A longer part is cut in pieces that fit, which the line breaks
// between only when it must, as it does between parts. No lesson has a part
// longer than 17 characters.
const longest = 20;
// Stryker disable next-line all: no page can tell this limit from none.
export const fits = new RegExp(`.{1,${longest}}`, "g");

// A name that ends where a part does, after a comma for one, may end its line
// there as it would inside a longer name: a history breaks a value so.
const ends = new RegExp(`(?:${part.source})$`);

// The units a number is never parted from, in a sentence or in a block.
export const units = "days?|hours?|minutes?|seconds?|s|USD|Events?";

// What breaks only between its parts: what lies between two spaces, and a
// number with its unit, which no line separates, as in '3 days'. The space
// stays a space, so that what is copied still runs.
export const runs = new RegExp(`((?:\\S|(?<=\\d) (?=(?:${units})\\b))+)`);

// Inline code. A name moves to the next line in one piece while it fits, and
// one longer than the line breaks between its parts, never inside one. Its last
// part is held apart, so that the comma or the full stop after the name goes
// with it to the next line, unless the name itself ends as a part does. A name
// no longer than a part may be is marked short: a table of three columns that
// holds a longer one leaves it the room of its row names. Nothing is added to
// its text: it is copied and read aloud as it is.
export const breakable = (code: string) =>
  code.split(runs).map((run, index) => {
    if (!(index % 2)) return run;
    const pieces = run
      .split(part)
      // Stryker disable next-line all: as above, no page has such a part.
      .flatMap((name) => name.match(fits)!);
    const last = !ends.test(run) && pieces.pop();
    return (
      // Stryker disable next-line EqualityOperator: the one name of 20 characters in a table is in one with longer names.
      <span key={index} className={styles.name} data-short={run.length <= longest || undefined}>
        {pieces.map((piece, index) => (
          <span key={index}>{piece}</span>
        ))}
        {last && (
          <span className={styles.last}>
            <span>{last}</span>
          </span>
        )}
      </span>
    );
  });
