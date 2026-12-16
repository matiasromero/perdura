import { en } from "./en";
import { es, type Dictionary } from "./es";

export type { Dictionary };

export const dictionaries = { es, en } satisfies Record<string, Dictionary>;

export type Locale = keyof typeof dictionaries;

export const locales = Object.keys(dictionaries) as Locale[];
