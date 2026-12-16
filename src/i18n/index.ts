import { notFound } from "next/navigation";
import { en } from "./en";
import { es, type Dictionary } from "./es";

export const dictionaries = { es, en } satisfies Record<string, Dictionary>;

export type Locale = keyof typeof dictionaries;

export const locales = Object.keys(dictionaries) as Locale[];

export function requireLocale(value: string): Locale {
  if (!Object.hasOwn(dictionaries, value)) notFound();
  return value as Locale;
}
