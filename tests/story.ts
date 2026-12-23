import type { Page } from "@playwright/test";
import type { Told } from "../src/simulator/scenario";

// What a step did: the only thing a simulator says aloud.
export const story = (page: Page) => page.locator("[aria-live=polite]");

// All of a step's story, as the page joins it.
export const said = ({ did, changed, why = "" }: Told) => did + changed.join("") + why;
