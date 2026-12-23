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
