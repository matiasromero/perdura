// Replaces {name} placeholders in a text.
export function fill(text: string, values: Record<string, string | number>) {
  return text.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
}
