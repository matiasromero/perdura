import {
  Children,
  cloneElement,
  isValidElement,
  type ElementType,
  type ReactElement,
  type ReactNode,
} from "react";
import { runs } from "./code";
import { keepUnits } from "./units";

type Cell = {
  children?: ReactNode;
  "data-only"?: string;
  scope?: string;
  "data-word"?: string;
  "data-label"?: ReactNode;
};

// A table of a lesson or of the reference, as its MDX writes it. CSS cannot
// read text, so a cell that holds nothing but inline code says so, with the
// steps its longest name is within, which are those at which a column keeps
// such a name whole: "12 16 20" for 12 characters or fewer, "16 20" up to 16,
// "20" up to 20, and no mark for a longer one. A cell with words gets none:
// they wrap around a name. And the words of a cell keep each number with its
// unit. Each cell of the body carries the name of its column, which the
// reference shows above it where the table is one block per row on a phone.
// `wide` marks a table that takes the margin too on a wide screen. The shape
// it needs, which every table of the MDX has: a `thead` with one row of cells
// that hold plain text, and a `tbody`.
export function Table({
  code,
  wide,
  children,
}: {
  code: ElementType;
  wide?: boolean;
  children: ReactNode;
}) {
  // Every table has a head, which gives the name of each column.
  const head = Children.toArray(children).find(
    (child) => isValidElement(child) && child.type === "thead",
  ) as ReactElement<{ children: ReactElement<Cell> }>;
  const labels = Children.map(
    head.props.children.props.children,
    (cell) => (cell as ReactElement<Cell>).props.children,
  )!;
  // The cells of a row, each one with the name of its column.
  const row = (child: ReactElement<Cell>) =>
    cloneElement(
      child,
      {},
      Children.map(child.props.children, (cell, index) => mark(cell, labels[index])),
    );
  const mark = (children: ReactNode, label?: ReactNode): ReactNode =>
    Children.map(children, (child) => {
      // Down through the tags of the table; what a component holds is its own,
      // as the code in a caption.
      if (!isValidElement<Cell>(child)) return child;
      const content = child.props.children;
      // Every child of the body is a row, also a component that gives one an
      // anchor, as the reference does.
      if (child.type === "tbody") return cloneElement(child, {}, Children.map(content as ReactElement<Cell>[], row));
      if (typeof child.type !== "string") return child;
      // Stryker disable next-line ConditionalExpression: without it the cells of the head would skip keepUnits and a caption would go through it, and no head cell or caption of the MDX holds a number with a unit, or only code.
      if (child.type !== "th" && child.type !== "td") return cloneElement(child, {}, mark(content));
      // A row's name of one word, as Schedule-To-Start, says so: on a wide
      // screen it keeps its line, where a browser breaks it at its hyphens.
      // CSS cannot tell one word from several, which still wrap between them,
      // nor plain text from code or a link. One word has no unit to keep.
      if (child.props.scope === "row" && typeof content === "string" && !content.match(/\s/))
        return cloneElement(child, { "data-word": "" });
      // Every cell of the lessons that holds only code holds one piece of it.
      const only = isValidElement<{ children: string }>(content) && content.type === code;
      const longest = only
        ? Math.max(...content.props.children.match(new RegExp(runs, "g"))!.map(({ length }) => length))
        : Infinity;
      const steps = [12, 16, 20].filter((step) => longest <= step).join(" ");
      return cloneElement(
        child,
        { "data-only": steps || undefined, "data-label": child.type === "td" ? label : undefined },
        keepUnits(content),
      );
    });
  return <table data-wide={wide ? "" : undefined}>{mark(children)}</table>;
}
