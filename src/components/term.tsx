import Link from "next/link";
import { Children, isValidElement, type ReactNode } from "react";
import { terms, type TermId } from "@/content/glossary";
import { lessonPath } from "@/content/stages";
import { dictionaries, type Locale } from "@/i18n";
import { fill } from "@/i18n/fill";
import { Popover } from "./popover";
import { withCode } from "./question";
import { glossaryTexts, lessonNumber } from "./reference";
import styles from "./term.module.css";

// A word that another lesson teaches: it opens what the glossary says of it,
// right there. A button and a popover of the browser: it works without
// JavaScript, Escape closes it and the focus goes back to the word.
export const Term = ({ id, children }: { id: TermId; children: ReactNode }) => (
  <span className={styles.tied}>
    <button type="button" className={styles.term} popoverTarget={`term-${id}`}>
      {children}
    </button>
  </span>
);

// The terms among the elements that a stage's MDX wrote, at any depth.
const termsIn = (nodes: ReactNode): TermId[] =>
  Children.toArray(nodes).flatMap((node) => {
    if (!isValidElement<{ id: TermId; children?: ReactNode }>(node)) return [];
    return node.type === Term ? [node.props.id] : termsIn(node.props.children);
  });

// What the terms of a stage open, once each. It goes after the stage and not
// beside the word: a paragraph holds its own text and nothing else.
export const Definitions = ({ lang, stage }: { lang: Locale; stage: ReactNode }) =>
  [...new Set(termsIn(stage))].map((id) => {
    const t = dictionaries[lang].term;
    const term = terms.find((term) => term.id === id);
    // Stryker disable next-line all: only a build that is about to fail gets here.
    if (!term) throw new Error(`Term: the glossary has no term "${id}"`);
    return (
      <Popover
        key={id}
        id={`term-${id}`}
        aria-labelledby={`term-${id}-name`}
        aria-describedby={`term-${id}-says`}
        className={styles.definition}
        data-pagefind-ignore=""
      >
        <strong id={`term-${id}-name`}>{term.name}</strong>
        {/* Its first sentence says what it is. The others go further. */}
        <p id={`term-${id}-says`}>
          {withCode(glossaryTexts[lang][id].definition.split(/(?<=\.) /)[0])}
        </p>
        <div className={styles.links}>
          <Link href={`/${lang}/${lessonPath(term.taught)}`}>
            {fill(t.lesson, { number: lessonNumber[term.taught] })}
          </Link>
          {/* A plain link: a client navigation would not mark the target. */}
          <a href={`/${lang}/reference/glossary/#${id}`}>{t.glossary}</a>
        </div>
      </Popover>
    );
  });
