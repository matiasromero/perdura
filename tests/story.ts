import type { Page } from "@playwright/test";
import type { Told } from "../src/simulator/scenario";

// What a step did: the only thing a simulator says aloud.
export const story = (page: Page) => page.locator("[aria-live=polite]");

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

// Goes through every run to its end, with the answers in turns from the first
// one on, and says where the history and its first row are at each step.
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
    const seen: { run: number; at: string; history: number; row: number }[] = [];
    const top = (part: HTMLElement) => part.getBoundingClientRect().top + scrollY;
    const look = (run: number) => {
      const [body] = table.tBodies;
      // Before anything is saved there is no row, and an empty table has no place for it.
      const row = body.rows.length ? top(body) : NaN;
      seen.push({ run, at: `run ${run + 1}, ${position()}`, history: top(table), row });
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
    return seen;
  }, first);

// The steps where something is not where it was at the first one with a row. On a
// phone, of the same run: the name of another choice can take one more line.
export const moved = (seen: Awaited<ReturnType<typeof places>>, width: number) =>
  seen.filter(({ run, history, row }) => {
    const first = seen.find((one) => one.row && (width > 832 || one.run === run))!;
    return Math.abs(history - first.history) > 0.5 || Math.abs(row - first.row) > 0.5;
  });
