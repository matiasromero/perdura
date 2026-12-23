import type { Page } from "@playwright/test";
import type { Told } from "../src/simulator/scenario";

// What a step did: the only thing a simulator says aloud.
export const story = (page: Page) => page.locator("[aria-live=polite]");

// All of a step's story, as the page joins it. When the step settles a
// prediction, what its answer is told takes the place of the why.
export const said = ({ did, changed, why = "" }: Told, verdict = why) =>
  did + changed.join("") + verdict;

// What the Worker has, at the foot of its panel.
export const memory = (page: Page) => page.locator("[data-empty] > p").last();

// Presses a button of the simulator by its place, and gives its name. The first
// one goes on, or is the first answer; the last one goes back. Inside the page:
// from here, each press would take ten times longer, and these tests go through
// every step.
export const press = (page: Page, index: number) =>
  page.evaluate(async (index) => {
    const button = [
      ...document.querySelectorAll<HTMLElement>("[data-scenario] [role=group] button"),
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
    const table = root.querySelector("table")!;
    const position = () =>
      all("p > span").find((text) => /^(Paso|Step) \d/.test(text.textContent))!.textContent;
    const seen: { at: string; history: number; row: number }[] = [];
    const look = (run: number) => {
      const [history, row] = [table, table.tBodies[0]].map(
        (part) => part.getBoundingClientRect().top + scrollY,
      );
      seen.push({ at: `run ${run + 1}, ${position()}`, history, row });
    };

    const radios = all<HTMLInputElement>("input[type=radio]");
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
        if (!end) await press(all("[role=group] button")[0]);
      }
    }
    return seen;
  }, first);

// The steps where something is not where it was at the first one.
export const moved = (seen: Awaited<ReturnType<typeof places>>) =>
  seen.filter(
    ({ history, row }) =>
      Math.abs(history - seen[0].history) > 0.5 || Math.abs(row - seen[0].row) > 0.5,
  );
