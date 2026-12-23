import type { Page } from "@playwright/test";
import type { Told } from "../src/simulator/scenario";

// What a step did: the only thing a simulator says aloud. The page around it may
// have other things to say.
export const story = (page: Page) => page.locator("[data-scenario] [aria-live=polite]");

// All of a step's story, as the page joins it. When the step settles a
// prediction, what its answer is told takes the place of the why.
export const said = ({ did, changed, why = "" }: Told, verdict = why) =>
  did + changed.join("") + verdict;

// The step the page shows, marked among those of its run.
export const shows = (page: Page, step: number) =>
  page.getByRole("radio", { name: new RegExp(`^(Paso|Step) ${step}(,|$)`), checked: true });

// What each choice left, or that nobody tried it, without the copy that makes
// room for it.
export const results = (page: Page) => page.locator("label small > :last-child");

// What the Worker has, at the foot of its panel.
export const memory = (page: Page) => page.locator("[data-empty] > p").last();

// The rows of the history, without the one that puts some of them together.
export const events = (page: Page) =>
  page.locator("[data-all] tbody tr:not(:has([aria-expanded]))");

// What goes on, or the answers to choose from, and what goes back. Inside a line
// of text or a table, a button leads to another run.
export const buttons = (page: Page) =>
  page.locator("[data-scenario]").getByRole("button").and(page.locator(":not(p, td) > button"));

// Presses one of them by its place, and gives its name. The first one goes on,
// or is the first answer; the last one goes back. Inside the page: from here,
// each press would take ten times longer, and these tests go through every step.
export const press = (page: Page, index: number) =>
  page.evaluate(async (index) => {
    const button = [
      ...document.querySelectorAll<HTMLElement>("[data-scenario] :not(p, td) > button"),
    ]
      .filter((one) => !one.closest("[aria-hidden=true]"))
      .at(index)!;
    const name = button.textContent;
    button.click();
    await new Promise((drawn) => setTimeout(drawn));
    return name;
  }, index);

// Which parts of what a step did cannot be seen: outside the window or, on a
// phone, under the buttons fixed over the page. There the rows can be further
// down: the phrase beside their title is then over the buttons too.
export const missed = (page: Page) =>
  page.evaluate(async () => {
    const root = document.querySelector("[data-scenario]")!;
    const all = (selector: string) =>
      [...root.querySelectorAll(selector)].filter((one) =>
        one.checkVisibility({ visibilityProperty: true }),
      );
    const controls = root.querySelector("[class*='_controls']")!;
    const fixed = getComputedStyle(controls).position === "sticky";
    // It is known one frame later what is under them.
    if (fixed)
      for (let turn = 0; turn < 2; turn++)
        await new Promise((drawn) => requestAnimationFrame(() => setTimeout(drawn)));
    const [strip] = all("[class*='_headline']");
    const end = fixed ? (strip ?? controls).getBoundingClientRect().top : innerHeight;
    const out = (selector: string) =>
      all(selector).some((part) => {
        const { top, bottom, height } = part.getBoundingClientRect();
        return top < 0 || bottom > end + height / 10;
      });
    const half = all("[class*='_run'] > p").some((line) => {
      const { top, bottom } = line.getBoundingClientRect();
      return top < 0 && bottom > 1;
    });
    const news = all("caption span").at(-1)!.textContent;
    const rows = "tbody tr:is([data-fresh], [data-reading=true], [data-same], [class*='_pending'])";
    return [
      out("[aria-live]") && "the story",
      half && "half of the line over the story",
      out("pre :is([data-active], svg[data-fresh])") && "the code",
      !fixed && out(rows) && "the rows",
      // It names the Events the step is about, if there is any.
      out("caption span:last-child") && /\d/.test(news) && !strip && "the phrase",
    ].filter(Boolean);
  });

// Goes through every run to its end, with the answers in turns from the first
// one on, and says where the history and its first row are at each step, and how
// much of the story is under what is asked or offered below it.
export const places = (page: Page, first: number) =>
  page.evaluate(async (first) => {
    const root = document.querySelector("[data-scenario]")!;
    // The copies that only make room are left out.
    const all = <Kind extends HTMLElement>(selector: string) =>
      [...root.querySelectorAll<Kind>(selector)].filter((one) => !one.closest("[aria-hidden=true]"));
    const press = async (control: HTMLElement) => {
      control.click();
      await new Promise((drawn) => setTimeout(drawn));
    };
    const table = root.querySelector<HTMLTableElement>("[data-all]")!;
    const position = () => all("[aria-live] > span")[0].textContent;
    const seen: { run: number; at: string; history: number; row: number; under: number }[] = [];
    const top = (part: HTMLElement) => part.getBoundingClientRect().top + scrollY;
    const [live] = all("[aria-live]");
    const [controls] = all("[class*='_controls']");
    // On a phone it is fixed below, over anything.
    const fixed = getComputedStyle(controls).position === "sticky";
    const look = (run: number) => {
      const [body] = table.tBodies;
      // Before anything is saved there is no row, and an empty table has no place for it.
      const row = body.rows.length ? top(body) : NaN;
      const end = top(live) + live.offsetHeight;
      const under = fixed ? 0 : Math.max(0, end - top(controls.children[0] as HTMLElement));
      seen.push({ run, at: `run ${run + 1}, ${position()}`, history: top(table), row, under });
    };

    const radios = all<HTMLInputElement>("label:has(small) > input");
    // The home page has one run, and nothing to choose.
    for (const [run, radio] of (radios.length ? radios : [undefined]).entries()) {
      if (radio) {
        // Choosing another one and coming back forgets the answer.
        await press(radios.at(run - 1)!);
        await press(radio);
      }
      for (let end = false; !end; ) {
        look(run);
        const [question] = all("fieldset[tabindex]");
        if (question) {
          const answers = question.querySelectorAll("button");
          await press(answers[(first + run) % answers.length]);
          look(run);
        }
        const [step, last] = position().match(/\d+/g)!;
        end = step === last;
        if (!end) await press(all(":not(p, td) > button")[0]);
      }
    }
    // With all of them tried, the end of each one also says what they show together.
    for (const [run, radio] of radios.entries()) {
      await press(radio);
      await press(all("label:not(:has(small)) > input").at(-1)!);
      look(run);
    }
    return seen;
  }, first);

// The steps where something is not where it was at the first one with a row, or
// covers the story. On a phone, of the same run: the name of another choice can
// take one more line.
export const moved = (seen: Awaited<ReturnType<typeof places>>, width: number) =>
  seen.filter(({ run, history, row, under }) => {
    const first = seen.find((one) => one.row && (width > 832 || one.run === run))!;
    return under || Math.abs(history - first.history) > 0.5 || Math.abs(row - first.row) > 0.5;
  });
