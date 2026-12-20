import { createElement, Fragment, type ReactNode } from "react";

// Replaces {name} placeholders in a text.
export function fill(text: string, values: Record<string, string | number>) {
  return text.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
}

// Puts elements, such as links, in the {name} placeholders of a text. Split by
// a group, the text has a name at every odd place.
export function fillNodes(text: string, nodes: Record<string, ReactNode>) {
  return createElement(
    Fragment,
    null,
    ...text.split(/\{(\w+)\}/).map((part, index) => (index % 2 ? nodes[part] : part)),
  );
}
