import { Children, cloneElement, isValidElement, type ElementType, type ReactNode } from "react";
import { runs } from "./code";
import { keepUnits } from "./units";

type Cell = { children?: ReactNode; "data-only"?: string; scope?: string; "data-word"?: string };

// A table of a lesson, as its MDX writes it. CSS cannot read text, so a cell
// that holds nothing but inline code says so, with the steps its longest name
// is within, which are those at which a column keeps such a name whole: "12
// 16 20" for 12 characters or fewer, "16 20" up to 16, "20" up to 20, and no
// mark for a longer one. A cell with words gets none: they wrap around a name.
// And the words of a cell keep each number with its unit.
export function Table({ code, children }: { code: ElementType; children: ReactNode }) {
  const mark = (children: ReactNode): ReactNode =>
    Children.map(children, (child) => {
      // Down through the tags of the table; what a component holds is its own,
      // as the code in a caption.
      if (!isValidElement<Cell>(child) || typeof child.type !== "string") return child;
      const content = child.props.children;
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
      return cloneElement(child, { "data-only": steps || undefined }, keepUnits(content));
    });
  return <table>{mark(children)}</table>;
}
