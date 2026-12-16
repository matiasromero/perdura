import type { Locale } from "@/i18n";
import type { PathText } from "./lessons";
import { pathEn } from "./path.en";
import { pathEs } from "./path.es";

export const pathTexts: Record<Locale, PathText> = { es: pathEs, en: pathEn };
