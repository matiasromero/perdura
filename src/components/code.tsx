import styles from "./code.module.css";

// The parts of a name. A capital after a lower-case letter starts one, and so
// does a hyphen after a letter, a digit or an underscore: a break after a
// hyphen would be one the browser takes even when the name fits. A dot, an
// underscore or an equals sign ends one.
const part = /(?<=[a-z])(?=[A-Z])|(?<=[._=])|(?<=\w)(?=-)/;

// Inline code. A name moves to the next line in one piece while it fits, and
// one longer than the line breaks between its parts, never inside one. Nothing
// is added to its text: it is copied and read aloud as it is written.
export const breakable = (code: string) =>
  code.split(/(\S+)/).map((run, index) =>
    index % 2 ? (
      <span key={index} className={styles.name}>
        {run.split(part).map((piece, index) => (
          <span key={index}>{piece}</span>
        ))}
      </span>
    ) : (
      run
    ),
  );
