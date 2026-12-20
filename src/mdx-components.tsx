import type { MDXComponents } from "mdx/types";

// Required by @next/mdx. Each lesson and reference page passes its own components.
// Stryker disable next-line all: Next.js needs this file, and the pages pass their own components.
export function useMDXComponents(): MDXComponents {
  return {};
}
