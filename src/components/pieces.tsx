import { Children, isValidElement, type ReactNode } from "react";
import styles from "./pieces.module.css";
import { keepUnits, Paragraph } from "./units";

// A name, what it does, what it says to the service and the pieces inside it.
// MDX wraps the text and whatever follows it in a paragraph: its content goes
// straight in, and each kind of child takes its own place.
function Part({ name, children }: { name: string; children: ReactNode }) {
  // As a list first: a part with nothing inside is an empty list, not null.
  const content = Children.map(Children.toArray(children), (child) =>
    isValidElement<{ children: ReactNode }>(child) && child.type === Paragraph
      ? child.props.children
      : child,
  );
  const of = (type: unknown) =>
    content.filter((child) => isValidElement(child) && child.type === type);
  const said = content.filter(
    (child) => !isValidElement(child) || (child.type !== Piece && child.type !== Call),
  );
  return (
    <div>
      <dt>{name}</dt>
      <dd>
        <span>{keepUnits(said)}</span>
        {of(Call)}
        <dl className={styles.group}>{of(Piece)}</dl>
      </dd>
    </div>
  );
}

export function Piece(props: { name: string; children: ReactNode }) {
  return <Part {...props} />;
}

// The concepts, laid out like the simulator: what can die above the line, what
// the service keeps below it.
export function Diagram({ children }: { children: ReactNode }) {
  return (
    <div className={styles.pieces} data-wide="">
      {children}
    </div>
  );
}

// Programs that share nothing but the line they rest on, side by side.
export function Programs({ children }: { children: ReactNode }) {
  return <div className={`${styles.top} ${styles.programs}`}>{children}</div>;
}

export function Program(props: { name: string; children: ReactNode }) {
  return (
    <dl className={styles.worker}>
      <Part {...props} />
    </dl>
  );
}

// Without a name, only its pieces, side by side.
export function Service({ name, children }: { name?: string; children: ReactNode }) {
  return (
    <div className={styles.saved}>
      {name ? (
        <dl>
          <Part name={name}>{children}</Part>
        </dl>
      ) : (
        <dl className={styles.group}>{children}</dl>
      )}
    </div>
  );
}

// What a program says to the service, pointing at the line it crosses.
export function Call({ children }: { children: ReactNode }) {
  return (
    <p className={styles.call}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 2v11M3.5 8.5 8 13l4.5-4.5" />
      </svg>
      {/* One sentence: its code flows with the words, never as a column of its own. */}
      <span>{children}</span>
    </p>
  );
}
