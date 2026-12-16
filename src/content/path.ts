import { bodies } from "./bodies";
import { levels } from "./lessons";

export const path = levels.map((level, levelNumber) => ({
  ...level,
  number: levelNumber,
  lessons: level.lessons.map((lesson, index) => ({
    ...lesson,
    levelId: level.id,
    number: `${levelNumber}.${index + 1}`,
    ready: lesson.slug in bodies,
  })),
}));

export const lessons = path.flatMap((level) => level.lessons);

export const readyLessons = lessons.filter((lesson) => lesson.ready);
