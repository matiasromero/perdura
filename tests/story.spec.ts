import type { Locator, Page } from "@playwright/test";
import { buttons, events, missed, moved, places, press, story } from "./story";
import { expect, test } from "./test";

// What each step of each recorded run did: the Events it brought, among those
// in sight, the one that is read, the one that is compared with what the code
// asks for, and the charge that was made. The first step of a run did nothing.
type Fact = {
  saved?: number[];
  read?: number;
  same?: number;
  different?: number;
  charge?: string;
};
const resumed: Fact = { saved: [12], read: 7, same: 5 };
const charged = (first?: string, second?: string): Fact[] => [
  {},
  { saved: [1, 5] },
  { charge: first },
  {},
  { saved: [6, 7], charge: second },
  { saved: [11] },
];
// Each of the two histories of a replay test starts the same.
const replayed: Fact = { read: 7, same: 5 };
const lessons: Record<
  "crash" | "change" | "cut" | "undo" | "replay",
  { path: string; runs: Record<string, Fact[]> }
> = {
  crash: {
    path: "durable-execution",
    runs: {
      wait: [
        {},
        { saved: [1, 5] },
        { saved: [7, 11] },
        {},
        { saved: [12] },
        { read: 7 },
        { read: 12 },
        { saved: [16] },
        { saved: [18, 22] },
      ],
      quote: [
        {},
        { saved: [1, 5] },
        {},
        {},
        {},
        { saved: [7] },
        { read: 7 },
        { saved: [11] },
        { saved: [12, 16] },
        { saved: [18, 22] },
      ],
      reminder: [
        {},
        { saved: [1, 5] },
        { saved: [7, 11] },
        { saved: [12, 16] },
        {},
        {},
        {},
        { saved: [18] },
        { read: 7 },
        { read: 12 },
        { read: 18 },
        { saved: [22] },
      ],
    },
  },
  change: {
    path: "replay-and-determinism",
    runs: {
      reorder: [
        {},
        {},
        resumed,
        { different: 11 },
        { saved: [15] },
        { read: 7, same: 5 },
        { read: 12, same: 11 },
        { saved: [19] },
        { saved: [21, 25] },
      ],
      "longer-wait": [
        {},
        {},
        resumed,
        { read: 12, same: 11 },
        { saved: [16] },
        { saved: [18, 22] },
      ],
      "new-step": [
        {},
        {},
        resumed,
        { read: 12, same: 11 },
        { saved: [16] },
        { saved: [18, 22] },
        { saved: [24, 28] },
      ],
    },
  },
  cut: {
    path: "idempotency",
    runs: {
      "lost-answer": charged("charge-1", "charge-2"),
      "lost-request": charged(undefined, "charge-1"),
      "with-key": charged("charge-1"),
    },
  },
  undo: {
    path: "saga",
    runs: {
      "card-declined": [
        {},
        { saved: [1, 5] },
        { saved: [7, 11] },
        { saved: [13, 17] },
        { saved: [19] },
        { saved: [23] },
        { saved: [25, 29] },
        { saved: [31, 35] },
        { saved: [37] },
        { saved: [41] },
      ],
      "lost-answer-before": [
        {},
        { saved: [1, 5] },
        {},
        { saved: [6, 7] },
        { saved: [11] },
        { saved: [13] },
        { saved: [17] },
      ],
      "lost-answer-after": [{}, { saved: [1, 5] }, {}, { saved: [6, 7] }, {}, { saved: [11] }],
    },
  },
  replay: {
    path: "replay-in-ci",
    runs: {
      "order-first": [{}, {}, replayed, { different: 11 }, replayed, { different: 11 }, {}],
      "charge-first": [
        {},
        {},
        replayed,
        { same: 11 },
        replayed,
        { read: 12, same: 11 },
        { different: 17 },
        {},
      ],
      "higher-price": [
        {},
        {},
        replayed,
        { same: 11 },
        replayed,
        { read: 12, same: 11 },
        { read: 19, same: 17 },
        { same: 23 },
        {},
      ],
    },
  },
};
type Lesson = keyof typeof lessons;
const names = Object.keys(lessons) as Lesson[];
const home: Fact[] = [{}, {}, { saved: [12], read: 7 }, { read: 12 }, { saved: [16] }];

// How each language says it: in the story, beside the title of the history and
// at the foot of the Worker.
const words = {
  es: {
    saved: /nuevos? Events? (\d+)(?: y (\d+))?/gi,
    read: /se lee el Event (\d+)/gi,
    same: /coincide con el Event (\d+)|(?<!no )coincide el Event (\d+)/gi,
    different: /No coincide el Event (\d+)/g,
    news: ({ saved = [], read, same, different }: Fact) => [
      saved.length === 1 && `Nuevo: Event ${saved[0]}`,
      saved.length === 2 && `Nuevos: Events ${saved.join(" y ")}`,
      same && `Coincide el Event ${same}`,
      different && `No coincide el Event ${different}`,
      read && !same && `Se lee el Event ${read}`,
    ],
    nothing: "Sin Events nuevos",
    runs: /ejecutando|deshaciendo|intento/,
    lost: /se perdió/,
    empty: /nada todavía|sin memoria/,
    got: /^Worker: recibió (?:un error, )?(.+)\.$/,
    charge: /nuevo cobro, (charge-\d)/,
    charges: /(ningún|\d) cobros?/,
  },
  en: {
    saved: /new Events? (\d+)(?: and (\d+))?/gi,
    read: /Event (\d+) is being read/g,
    same: /matches Event (\d+)|Event (\d+) matches/g,
    different: /Event (\d+) does not match/g,
    news: ({ saved = [], read, same, different }: Fact) => [
      saved.length === 1 && `New: Event ${saved[0]}`,
      saved.length === 2 && `New: Events ${saved.join(" and ")}`,
      same && `Event ${same} matches`,
      different && `Event ${different} does not match`,
      read && !same && `Event ${read} is being read`,
    ],
    nothing: "No new Events",
    runs: /running|undoing|attempt/,
    lost: /\blost\b/,
    empty: /nothing yet|with no memory/,
    got: /^Worker: it got (?:an error, )?(.+)\.$/,
    charge: /new charge, (charge-\d)/,
    charges: /(no|\d) charges?/,
  },
};
type Language = keyof typeof words;
const languages = Object.keys(words) as Language[];

// Everything a step says and leaves marked, but only what can be seen.
const look = (page: Page) =>
  page.evaluate(() => {
    const plain = (one: Element) =>
      (one.getAttribute("aria-label") ?? one.getAttribute("data-word") ?? one.textContent)
        .replaceAll("\u00a0", " ")
        .trim();
    const texts = (selector: string) =>
      [...document.querySelectorAll(`[data-scenario] ${selector}`)]
        .filter((one) => one.checkVisibility({ visibilityProperty: true }))
        .map(plain);
    // The row of an attempt has no number.
    const events = (rows: string) =>
      texts(`tbody tr${rows} > td:first-child`).filter(Boolean).map(Number);
    return {
      position: texts("[aria-live] > span")[0],
      did: texts("[aria-live] p")[0],
      lines: texts("[aria-live] li"),
      events: {
        saved: events(":has(strong)"),
        read: events("[data-reading=true]"),
        same: events("[data-same=true]"),
        different: events("[data-same=false]"),
      },
      // The rows that stand out from the rest.
      lit: [...document.querySelectorAll("table[data-all] tbody tr")]
        .filter((row) => getComputedStyle(row).backgroundColor !== "rgba(0, 0, 0, 0)")
        .map((row) => plain(row.firstElementChild!))
        .filter(Boolean),
      news: texts("caption span").at(-1),
      // Where the history is kept, if its title says so.
      file: texts("caption div > span:first-child > span")[0] ?? "",
      // The word of each new row or attempt, and of each line of the code.
      words: [...texts("tbody strong"), ...texts("[data-word]")],
      // The rows where that word is too close to their state.
      crowded: [...document.querySelectorAll("tbody strong")]
        .filter((word) => {
          const { right } = word.previousElementSibling!.getBoundingClientRect();
          return word.getBoundingClientRect().left - right < 8;
        })
        .map((word) => plain(word.closest("tr")!)),
      status: texts("[data-empty] > div > span")[0],
      // The line that is filled, if there is one.
      filled: [...document.querySelectorAll("[data-active]")].filter(
        (line) => getComputedStyle(line, "::before").backgroundColor !== "rgba(0, 0, 0, 0)",
      ).length,
      memory: texts("[data-empty] > p").at(-1)!,
      charges: texts("ul[aria-label] > li"),
      total: texts("[role=group] [role=group] > p").at(-1),
      // The two marks of each line of the code: of each Worker, or of each attempt.
      marks: [...document.querySelectorAll("[data-scenario] pre code > span")].flatMap((line) =>
        [...line.children].slice(0, 2).map((mark) => mark.getAttribute("aria-label") ?? ""),
      ),
      // What a box marks: what a Worker did on a line, its status or a value.
      boxed: [...document.querySelectorAll("[data-scenario] [data-fresh]:is(svg, span, code)")]
        .filter((one) => {
          const box = getComputedStyle(one, one.matches("svg") ? null : "::after");
          return (
            one.checkVisibility({ visibilityProperty: true }) &&
            (box.outlineStyle === "solid" || box.borderTopStyle === "solid")
          );
        })
        .map(plain),
    };
  });
type Look = Awaited<ReturnType<typeof look>>;

const count = (all: string[], one: string) => all.filter((other) => other === one).length;

// What the story says, what the run did and what the screen shows are the same.
function agree(lang: Language, where: string, fact: Fact, seen: Look, before?: Look) {
  const w = words[lang];
  const { saved = [], read, same, different, charge } = fact;
  const told = seen.lines.join(" ");
  const named = (pattern: RegExp) =>
    [...told.matchAll(pattern)].flatMap(([, ...ids]) => ids.filter(Boolean).map(Number));

  const events = {
    saved,
    read: read ? [read] : [],
    same: same ? [same] : [],
    different: different ? [different] : [],
  };
  expect(seen.events, `${where}: rows`).toEqual(events);
  const about = Object.values(events).flat().sort((one, other) => one - other);
  expect(seen.lit, `${where}: rows that stand out`).toEqual(about.map(String));
  expect(seen.crowded, `${where}: rows`).toEqual([]);
  expect(
    {
      saved: named(w.saved),
      read: named(w.read),
      same: named(w.same),
      different: named(w.different),
    },
    `${where}: story`,
  ).toEqual(events);
  // Beside the title, all of it in a few words. The first step did nothing.
  const news = w.news(fact).filter(Boolean).join(". ") || w.nothing;
  expect(seen.news, `${where}: beside the title`).toBe(before ? news : "");

  // The line is filled only while a Worker runs it: nobody runs the one of the wait.
  expect(seen.filled, `${where}: the line`).toBe(w.runs.test(seen.status) ? 1 : 0);
  expect(count(seen.boxed, seen.status), `${where}: status`).toBe(
    before && seen.status !== before.status ? 1 : 0,
  );
  expect(seen.boxed.filter((one) => seen.marks.includes(one)), `${where}: marks`).toEqual(
    before ? seen.marks.filter((mark, at) => mark && mark !== before.marks[at]) : [],
  );

  // The Worker of 2.6 has a list: saga.spec.ts compares it, and the other systems.
  if (seen.memory.includes("undo")) return;
  if (seen.total) {
    // The charges, and what the Worker got back.
    const made = seen.charges.filter((text) => /USD(Nuevo|New)/.test(text));
    expect(made.map((text) => text.slice(0, 8)), `${where}: new charge`).toEqual(
      charge ? [charge] : [],
    );
    expect(told.match(w.charge)?.[1], `${where}: new charge, told`).toBe(charge);
    const world = seen.lines.find((line) => /^(Sistema de pagos|Payment system)/.test(line)) ?? "";
    const many = world.match(w.charges)?.[1];
    if (many) expect(seen.charges, `${where}: charges`).toHaveLength(Number(many) || 0);
    const amount = world.match(/\d+ USD/)?.[0];
    if (amount) expect(seen.total, `${where}: total`).toMatch(new RegExp(` ${amount}$`));

    const got = seen.lines.map((line) => line.match(w.got)?.[1]).find(Boolean);
    const value = w.empty.test(seen.memory) ? undefined : seen.memory.replace(/^.*?: /, "");
    const fresh = before && seen.memory !== before.memory ? value : undefined;
    expect(got, `${where}: what the Worker got`).toBe(fresh);
    if (fresh) expect(count(seen.boxed, fresh), `${where}: what the Worker got`).toBe(1);
    return;
  }

  // The memory: a step that gives the Worker the value, or takes it, says so.
  const value = /'quote-17'|\b120\b/;
  const state = (text: string) =>
    w.lost.test(text) ? "lost" : value.test(text) ? "known" : "empty";
  const now = state(seen.memory);
  const was = before && state(before.memory);
  const line =
    seen.lines.find((line) => /^Memor/.test(line)) ?? seen.lines.find((line) => w.empty.test(line));
  const changed = before && now !== was && [now, was].includes("known");
  if (changed || line) expect(line && state(line), `${where}: memory`).toBe(now);
  // In a box there, also when it is that of another history, and in the history
  // when the Event that keeps it is.
  const other = before && seen.file !== before.file;
  const recalled = (changed || other) && now === "known" ? 1 : 0;
  const stored = [...saved, read].includes(7) ? 1 : 0;
  expect(
    seen.boxed.filter((text) => text.replace(value, "") === "").length,
    `${where}: value`,
  ).toBe(recalled + stored);
  // The name of a file is in one when it is another.
  expect(count(seen.boxed, seen.file), `${where}: file`).toBe(other ? 1 : 0);
}

// Opens a run at its first step, once the script runs: only then is another
// step than the one the server sent there.
async function open(page: Page, lang: Language, name: Lesson) {
  const [run] = Object.keys(lessons[name].runs);
  await page.goto(`/${lang}/learn/${lessons[name].path}/practice/?${name}=${run}&step=1`);
  await expect(story(page)).toHaveText(/^(Paso|Step) 1 /);
}

// Goes to a step as a link to it does, without loading the page again.
const go = (page: Page, name: Lesson, run: string, step: number) =>
  page.evaluate(async (query) => {
    history.replaceState(null, "", query);
    dispatchEvent(new Event("simulator-position"));
    await new Promise((drawn) => setTimeout(drawn));
  }, `?${name}=${run}&step=${step}`);

for (const lang of languages) {
  for (const name of names)
    test(`${lang}: every step of "${name}" says what the history and the screen show`, async ({
      page,
    }) => {
      await open(page, lang, name);
      for (const [run, facts] of Object.entries(lessons[name].runs)) {
        let before: Look | undefined;
        for (const [step, fact] of facts.entries()) {
          await go(page, name, run, step);
          const seen = await look(page);
          expect(seen.position).toMatch(new RegExp(` ${step} \\w+ ${facts.length - 1}\\.$`));
          agree(lang, `${run} ${step}`, fact, seen, before);
          before = seen;
        }
      }
    });

  test(`${lang}: every step of the home page says what the history and the screen show`, async ({
    page,
  }) => {
    await page.goto(`/${lang}/`);
    // Only the script puts the answers there.
    await expect(page.getByRole("button", { name: "No", exact: true })).toBeVisible();
    const on: Look[] = [];
    for (const [step, fact] of home.entries()) {
      // An answer, which is not a step, and then the only button.
      if (step === 1) await press(page, 1);
      if (step) await press(page, 0);
      on.push(await look(page));
      agree(lang, `home ${step}`, fact, on[step], on[step - 1]);
    }
    // And the same on the way back.
    for (const seen of on.toReversed().slice(1)) {
      await press(page, -1);
      expect(await look(page)).toEqual(seen);
    }
  });

  for (const name of names)
    test(`${lang}: every step of "${name}" is marked the same from a link, after a press and going back, and its button is never the one before`, async ({
      page,
    }) => {
      const pressed: string[] = [];
      await open(page, lang, name);
      const runs = Object.entries(lessons[name].runs);
      for (const [index, [run, facts]] of runs.entries()) {
        const linked: Look[] = [];
        await page.emulateMedia({ reducedMotion: "reduce" });
        for (const step of facts.keys()) {
          await go(page, name, run, step);
          linked.push(await look(page));
        }

        await page.emulateMedia({ reducedMotion: "no-preference" });
        await go(page, name, run, 0);
        const on = [await look(page)];
        while (on.length < facts.length) {
          pressed.push(await press(page, 0));
          const seen = await look(page);
          // An answer goes nowhere.
          if (seen.position !== on.at(-1)!.position) on.push(seen);
        }
        expect(on, run).toEqual(linked);

        const back = [on.at(-1)!];
        while (back.length < facts.length) {
          await press(page, -1);
          back.unshift(await look(page));
        }
        expect(back, run).toEqual(linked);

        // From the end, to the next run.
        await go(page, name, run, facts.length - 1);
        if (index < runs.length - 1) pressed.push(await press(page, 0));
      }
      expect(pressed.filter((label, index) => label === pressed[index + 1])).toEqual([]);
    });

  for (const name of names)
    test(`${lang}: the line and the rows stay still at every step of "${name}", whatever is answered`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, lang, name);
      const steps = Object.values(lessons[name].runs).flat().length;
      // Three narrow ones and three wide ones: every run gets there three answers,
      // all it has, or all but one of the four of a replay test.
      for (const [index, width] of [320, 360, 375, 768, 1024, 1280].entries()) {
        await page.setViewportSize({ width, height: 900 });
        const seen = await places(page, index);
        // Every run to its end, and where it asks, also after the answer. Then the
        // three ends again, once all of them were tried.
        expect(seen).toHaveLength(steps + 6);
        expect(moved(seen, width), `${width}px`).toEqual([]);
      }
    });
}

// A laptop, and the two phones that have the least room for all of it.
for (const [lang, width, height] of [
  ["es", 1280, 900],
  ["en", 1280, 900],
  ["es", 375, 812],
  ["en", 375, 812],
  ["es", 375, 667],
  ["en", 375, 667],
] as const)
  test(`${lang}: what each press did is on a screen of ${width} by ${height}`, async ({ page }) => {
    // A scroll is then instant.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    for (const name of names) {
      await page.goto(`/${lang}/learn/${lessons[name].path}/practice/`);
      const steps = Object.values(lessons[name].runs).flat().length;
      // Every step of the three runs, after each one's first, with an answer in each,
      // and what leads to the next one.
      for (let count = 1; count <= steps + 2; count++) {
        const pressed = await press(page, 0);
        expect(await missed(page), `${name}, press ${count}: ${pressed}`).toEqual([]);
      }
      // To the very end.
      await expect(story(page)).toHaveText(/^\w+ (\d+) \w+ \1\. /);
    }
  });

test("a lesson opens with its choices and its first button in sight", async ({ page }) => {
  const [choices, first] = [page.locator("label:has(small)"), buttons(page).first()];
  for (const lang of languages)
    for (const name of names) {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/${lang}/learn/${lessons[name].path}/practice/`);
      await expect(first).toBeInViewport({ ratio: 1 });
      for (const choice of await choices.all())
        await expect(choice).toBeInViewport({ ratio: 1 });

      // On a phone it is fixed below, but never over the choices: it comes after them.
      for (const [width, height] of [
        [375, 812],
        [375, 667],
        [320, 640],
      ]) {
        await page.setViewportSize({ width, height });
        const covered = await choices.evaluateAll((all) =>
          all.filter((choice) => {
            choice.scrollIntoView({ block: "end", behavior: "instant" });
            const { left, bottom } = choice.getBoundingClientRect();
            return !choice.contains(document.elementFromPoint(left + 8, bottom - 8));
          }).length,
        );
        expect(covered, `${lang}, ${name}, ${width} by ${height}`).toBe(0);
        await story(page).evaluate((part) => part.scrollIntoView({ behavior: "instant" }));
        await expect(first).toBeInViewport({ ratio: 1 });
      }
    }
});

test("on a phone, the phrase of the history is over the button until the history is in sight", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "es", "crash");
  const strip = page.locator("[data-scenario] p", { hasText: /^Historial [NS]/ });
  const show = (part: Locator) =>
    part.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(strip).toHaveText("Historial Nuevos: Events 1 y 5");
  // The story already said it.
  await expect(strip).toHaveAttribute("aria-hidden", "true");
  const title = page.locator("[data-all] caption");
  await show(title);
  await expect(strip).toHaveCount(0);
  await show(story(page));
  await expect(strip).toBeVisible();
  // Further down than the history, there is nothing to announce.
  await show(page.locator("[data-scenario] summary").last());
  await expect(strip).toHaveCount(0);

  // The next press brings back the story, and says its own.
  await press(page, 0);
  await expect(strip).toHaveText("Historial Nuevos: Events 7 y 11");
  // This step has a hint, and the one before had none. Behind it, the title is as
  // hidden as behind the button.
  await page.evaluate(async () => {
    const top = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().top;
    const under = top("caption span:last-child") - top("p[id$=-hint]");
    scrollBy({ top: under, behavior: "instant" });
    for (let turn = 0; turn < 2; turn++)
      await new Promise((drawn) => requestAnimationFrame(() => setTimeout(drawn)));
  });
  await expect(strip).toBeVisible();
  // Nor is there anything when a step leaves the history as it was, though its
  // title is under what goes with the button.
  await press(page, 0);
  await press(page, 0);
  await expect(story(page)).toContainText("Historial: igual.");
  const top = async (part: Locator) => (await part.boundingBox())!.y;
  expect(await top(title)).toBeGreaterThan(await top(page.locator("p[id$=-hint]")));
  await expect(strip).toHaveCount(0);

  // With the buttons in their place, nothing covers it.
  await page.setViewportSize({ width: 1280, height: 500 });
  await go(page, "crash", "wait", 1);
  await show(story(page));
  await expect(title).not.toBeInViewport();
  await expect(strip.filter({ visible: true })).toHaveCount(0);
});

test("on a phone, the Tab key stops at nothing that is under the buttons", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`/es/learn/${lessons.change.path}/practice/`);
  const choice = page.locator("label:has(small) > :checked");
  const stops = new Set<string>();
  const covered: string[] = [];
  const { reorder, ...others } = lessons.change.runs;
  const end = reorder.length + Object.values(others).flat().length + 2;
  for (let count = 1; count <= end; count++) {
    const pressed = await press(page, 0);
    // Every step of the first run, and the end of the last one, with all the results:
    // the buttons are the highest there.
    if (count > reorder.length && count < end) continue;
    // From the choice to what the simulator ends with, and at the end also back.
    await choice.focus();
    for (const key of count < end ? ["Tab"] : ["Tab", "Shift+Tab"])
      for (let last = false; !last; ) {
        await page.keyboard.press(key);
        const stop = await choice.evaluate((choice) => {
          const active = document.activeElement as HTMLElement;
          // What is seen of one to choose is its label.
          const one = active.closest("label") ?? active;
          const { left, top, width, height } = one.getBoundingClientRect();
          const front = document.elementFromPoint(left + width / 2, top + height / 2);
          return { name: one.innerText, seen: one.contains(front), first: active === choice };
        });
        last = stop.first || stop.name.startsWith("Leer las tres");
        stops.add(stop.name);
        if (!stop.seen) covered.push(`${pressed}, ${key}: ${stop.name}`);
      }
  }
  expect(covered).toEqual([]);
  for (const name of ["Elegir otro", "Ya estaban: 1 y 5", "Ver el error grabado", "Mostrar todos"])
    expect([...stops]).toContain(name);
});

for (const lang of languages)
  test(`${lang}: a letter or a number stays on the line of what it names`, async ({ page }) => {
    for (const name of names) {
      await open(page, lang, name);
      await go(page, name, Object.keys(lessons[name].runs)[0], 2);
      // All that a lesson can say, in every step, is there: as text, or making room.
      const said = (await page.locator("[data-scenario]").textContent())!;
      expect(said).toMatch(/(Worker|[Cc]ambio|[Cc]hange)\u00a0A/);
      expect(said).toMatch(/Events?\u00a01/);
      const apart =
        /.{0,20}\b(Events?|Worker|líneas?|lines?|lección|lesson|[Ii]ntento|[Aa]ttempt|[Cc]ambio|[Cc]hange|salida|code) ([ABC]|\d+)\b.{0,9}/g;
      expect(said.match(apart), name).toBeNull();
    }
  });

test("a step is said whole, in the only live region of the simulator", async ({ page }) => {
  for (const [path, text] of [
    [
      "/es/learn/durable-execution/practice/?crash=wait&step=2",
      "Paso 2 de 8. createQuote terminó.Historial: nuevo Event 7, 'quote-17'.Memoria: quote = 'quote-17'.Código: pasó a la línea 2, la espera. Nuevo Event 11.Primero se guarda el resultado; después sigue el código.",
    ],
    [
      "/en/learn/idempotency/practice/?cut=lost-answer&step=2",
      "Step 2 of 5. You cut the connection after the charge.Payment system: new charge, charge-1, 85 USD.Worker: it got an error, fetch failed.History: no change. Attempt 2 in 5 seconds.The charge was made, and nobody on your side knows.",
    ],
  ]) {
    await page.goto(path);
    const live = page.locator("[data-scenario]").locator("[aria-live], [role=status], [role=alert]");
    await expect(live).toHaveText([text]);
    await expect(live).toHaveAttribute("aria-atomic", "true");
  }
});

test("a press brings back to view the story, when it or the news of the history are not", async ({
  page,
}) => {
  // The line of the choice, that goes over the story.
  const run = page.getByText(/^Caída 1 de 3:/).filter({ visible: true });
  const top = () => run.evaluate((element) => element.getBoundingClientRect().top);
  // A scroll is then instant, and seen at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, "es", "crash");

  // On a phone, someone reads the last rows and presses the button there.
  await events(page).last().evaluate((row) => row.scrollIntoView());
  await expect(story(page)).not.toBeInViewport();
  await page.getByRole("button", { name: "Dejar que createQuote termine" }).click();
  await expect(story(page)).toBeInViewport({ ratio: 1 });
  expect(await top()).toBeLessThan(30);

  // Both are on the screen, but the buttons, fixed there, cover the news.
  const news = page.locator("caption span").last();
  await news.evaluate((element) =>
    scrollBy({ top: element.getBoundingClientRect().bottom - innerHeight + 8, behavior: "instant" }),
  );
  await expect(story(page)).toBeInViewport({ ratio: 1 });
  await expect(news).toBeInViewport({ ratio: 1 });
  expect(await top()).toBeGreaterThan(30);
  await page.getByRole("button", { name: "Matar el Worker A" }).click();
  expect(await top()).toBeLessThan(30);

  // Going back leaves the page where it is.
  await go(page, "crash", "wait", 1);
  await story(page).evaluate((element) =>
    scrollBy({ top: element.getBoundingClientRect().top + 20, behavior: "instant" }),
  );
  const left = await top();
  await page.getByRole("button", { name: "Paso anterior" }).click();
  await expect(story(page)).toHaveText(/^Paso 0 /);
  expect(await top()).toBe(left);

  // With the story in view and the title of the history below the screen.
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page, "crash", "wait", 2);
  await story(page).evaluate((element) =>
    scrollBy({ top: element.getBoundingClientRect().top - 450, behavior: "instant" }),
  );
  await expect(story(page)).toBeInViewport({ ratio: 1 });
  await expect(news).not.toBeInViewport();
  await page.getByRole("button", { name: "Matar el Worker A" }).click();
  expect(await top()).toBeLessThan(30);
});
