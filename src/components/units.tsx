import { Children, type ReactNode } from "react";

// A number and its unit move to the next line in one piece: "a los 90 s." never
// ends a line with "90". A no-break space is as wide as a space. The unit is a
// whole word, so "5 minutos" and "10 seconds" keep theirs. Code never comes here.
const unit = /(\d) (?=(?:s|ms|min|h|MB|GB|KB|USD|%)(?![\p{L}\p{N}]))/gu;

export const withUnits = (text: string) => text.replace(unit, "$1\u00a0");

// The same, for the words among an element's children.
export const keepUnits = (children: ReactNode) =>
  Children.map(children, (child) => (typeof child === "string" ? withUnits(child) : child));

// A paragraph of Markdown. Pieces take its words out of it.
export const Paragraph = ({ children }: { children?: ReactNode }) => <p>{keepUnits(children)}</p>;
