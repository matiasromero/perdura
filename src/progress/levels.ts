import { path } from "@/content/path";
import { lessonPath } from "@/content/stages";
import { pathTexts } from "@/content/texts";
import type { Locale } from "@/i18n";

export type Lesson = { id: string; number: string; title: string; href: string };
export type Level = { id: string; number: number; name: string; lessons: Lesson[] };

// The path as the parts that show progress take it. A page makes it on the
// server and hands it to them: the rest of the texts never reaches the browser.
export const levelsOf = (lang: Locale): Level[] =>
  path.map(({ id, number, lessons }) => ({
    id,
    number,
    name: pathTexts[lang].levels[id].name,
    lessons: lessons.map(({ slug, number }) => ({
      id: slug,
      number,
      title: pathTexts[lang].lessons[slug].title,
      href: `/${lang}/${lessonPath(slug)}`,
    })),
  }));
