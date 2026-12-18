import styles from "./code.module.css";

// The parts of a name. A capital after a lower-case letter starts one, and so
// does a hyphen after a letter, a digit, an underscore or a ">": a break after
// a hyphen would be one the browser takes even when the name fits. A dot, an
// underscore, an equals sign, a slash, a colon or a comma ends one: a path, an
// address and JSON break where a reader would break them.
const part = /(?<=[a-z])(?=[A-Z])|(?<=[._=/:,])|(?<=[\w>])(?=-)/;

// A part is never cut, so none may be longer than the narrowest line that
// holds code: 20.9 characters, in a history or a list on a phone. A longer one
// is cut in pieces that fit, which the line breaks between only when it must,
// as it does between parts. No lesson has a part longer than 17 characters.
// Stryker disable next-line all: no page can tell this limit from none.
const fits = /.{1,20}/g;

// Inline code. A name moves to the next line in one piece while it fits, and
// one longer than the line breaks between its parts, never inside one. Nothing
// is added to its text: it is copied and read aloud as it is written.
export const breakable = (code: string) =>
  code.split(/(\S+)/).map((run, index) =>
    index % 2 ? (
      <span key={index} className={styles.name}>
        {run
          .split(part)
          // Stryker disable next-line all: as above, no page has such a part.
          .flatMap((name) => name.match(fits)!)
          .map((piece, index) => (
            <span key={index}>{piece}</span>
          ))}
      </span>
    ) : (
      run
    ),
  );
