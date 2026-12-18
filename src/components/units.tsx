import { Children, type ReactNode } from "react";

// A number and its unit move to the next line in one piece: "a los 90 s." never
// ends a line with "90", nor "esperar 3 días" with "3". A unit is an
// abbreviation, or a unit of time as a word in either language, from the second
// to the day, which are the ones the lessons write, and a whole word: "3
// horarios" and "22 Events" keep their space, so a line can still break before
// what a number counts. In a calculation a sign goes with the number after
// it: "4 × 1.000 × 30 = 120.000" breaks only before a "×", and no line starts
// with "=" or "≈" or ends in a sign. A no-break space is as wide as a space.
// Code never comes here.
const unit =
  /(?<=\d) (?=(?:s|ms|min|h|MB|GB|KB|USD|%|(?:día|hora|minuto|segundo|day|hour|minute|second)s?)(?![\p{L}\p{N}]))|(?<=[×=≈]) (?=\d)| (?=[=≈] \d)/gu;

export const withUnits = (text: string) => text.replace(unit, "\u00a0");

// The same, for the words among an element's children.
export const keepUnits = (children: ReactNode) =>
  Children.map(children, (child) => (typeof child === "string" ? withUnits(child) : child));

// A paragraph of Markdown. Pieces take its words out of it.
export const Paragraph = ({ children }: { children?: ReactNode }) => <p>{keepUnits(children)}</p>;
