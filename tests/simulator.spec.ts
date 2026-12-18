import type { Page } from "@playwright/test";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import quote from "../src/simulator/histories/quote.json";
import reminder from "../src/simulator/histories/reminder.json";
import wait from "../src/simulator/histories/wait.json";
import { expect, test } from "./test";

const histories = { wait, quote, reminder };
type Crash = keyof typeof histories;
const practice = "/es/learn/durable-execution/practice/";
const at = (crash: Crash, step: number) => `${practice}?crash=${crash}&step=${step}`;

const code = [
  "export async function repairWorkflow(id: string) {",
  "  const quote = await createQuote(id);",
  "  await sleep('3 days');",
  "  await remindCustomer(id, quote);",
  "}",
];

// What each step must show. `saved` is how many recorded Events exist by then,
// and `press` the only button that goes on.
type Step = {
  status: string;
  line?: number;
  saved: number;
  reading?: number;
  pending?: [string, string];
  quote?: "known" | "lost";
  // What crosses the line when a press leads here.
  flight?: "save" | "recall" | "save recall";
  press: string;
  hint?: string;
};

const s = es.simulator;
const A = "Worker A, ejecutando";
const B = "Worker B, ejecutando";
const replaying = "Worker B, releyendo";

const ready: Step = {
  status: "Worker A, esperando",
  saved: 0,
  press: "Iniciar la reparación",
  hint: "El servicio le dará el trabajo al Worker A.",
};
const runningQuote: Step = {
  status: A,
  line: 1,
  saved: 5,
  pending: ["createQuote, intento 1", "En curso"],
  press: "Dejar que createQuote termine",
  hint: "El Worker informará el resultado.",
};
const runningWait: Step = {
  status: A,
  line: 2,
  saved: 11,
  quote: "known",
  press: "Dejar pasar los 3 días",
  hint: "Los 3 días los cuenta el servicio, no el Worker.",
};
const runningReminder: Step = {
  status: A,
  line: 3,
  saved: 16,
  pending: ["remindCustomer, intento 1", "En curso"],
  quote: "known",
  press: "Dejar que remindCustomer termine",
};
const kill = { press: "Matar el Worker A", hint: "Dejará de ejecutar el código y perderá su memoria." };
const down = { status: "Sin Worker" };
const start = {
  press: "Iniciar el Worker B",
  hint: "Le pedirá al servicio el trabajo pendiente.",
};
const follow = {
  press: "Dejar que el código siga",
  hint: "Tomará del historial lo que ya está guardado.",
};
const replay = (line: number, reading: number, saved: number): Step => ({
  status: replaying,
  line,
  saved,
  reading,
  quote: "known",
  ...follow,
});
// After replay, what comes is new, and the hint says so.
const fresh = { hint: "El paso siguiente no está en el historial: es trabajo nuevo." };
const end = { hint: "Ya no quedan pasos: la función termina." };
const done = {
  status: "Terminado",
  saved: 22,
  quote: "known" as const,
  hint: "Es el mismo código, pero no siempre se repite lo mismo.",
};

// An Activity cut off: the timeout, attempt 2 and, at last, a saved result.
const cut = (activity: string, saved: number, quote?: "lost"): Step[] => [
  {
    ...down,
    quote,
    saved,
    pending: [`${activity}, intento 1`, "Sin respuesta"],
    press: "Dejar pasar los 10 segundos",
    hint: `${activity} tiene 10 segundos para responder. Ese plazo es su timeout.`,
  },
  { ...down, quote, saved, pending: [`${activity}, intento 2`, "Espera un Worker"], ...start },
  {
    status: "Worker B, reintentando",
    saved,
    pending: [`${activity}, intento 2`, "En curso"],
    press: `Dejar que ${activity} termine`,
  },
  { status: "Worker B, esperando", saved: saved + 2, ...follow },
];

const scenarios: Record<Crash, Step[]> = {
  wait: [
    ready,
    runningQuote,
    { ...runningWait, ...kill, flight: "save recall" },
    {
      ...down,
      quote: "lost",
      saved: 11,
      press: "Dejar pasar los 3 días",
      hint: "Los 3 días los cuenta el servicio, no el Worker.",
    },
    { ...down, quote: "lost", saved: 13, ...start },
    { ...replay(1, 7, 14), flight: "recall" },
    { ...replay(2, 12, 14), ...fresh },
    { ...runningReminder, status: B },
    { ...done, press: "Probar la caída durante createQuote" },
  ],
  quote: [
    ready,
    { ...runningQuote, ...kill },
    ...cut("createQuote", 5).with(3, {
      status: "Worker B, esperando",
      saved: 7,
      flight: "save",
      ...follow,
    }),
    { ...replay(1, 7, 9), ...fresh, flight: "recall" },
    { ...runningWait, status: B },
    { ...runningReminder, status: B },
    { ...done, press: "Probar la caída durante remindCustomer" },
  ],
  reminder: [
    ready,
    runningQuote,
    { ...runningWait, flight: "save recall" },
    { ...runningReminder, ...kill },
    ...cut("remindCustomer", 16, "lost"),
    { ...replay(1, 7, 20), flight: "recall" },
    replay(2, 12, 20),
    { ...replay(3, 18, 20), ...end },
    { ...done, press: "Probar la caída durante la espera" },
  ],
};
const crashes = Object.keys(scenarios) as Crash[];

// What each Worker did by each step, on the three lines that do something.
const marks: Record<Crash, [string, string][]> = {
  wait: [
    ["", ""],
    ["en curso", ""],
    ["ejecutado, en curso", ""],
    ["ejecutado, murió", ""],
    ["ejecutado, murió", ""],
    ["ejecutado, murió", "leído del historial"],
    ["ejecutado, murió", "leído del historial, leído del historial"],
    ["ejecutado, murió", "leído del historial, leído del historial, en curso"],
    ["ejecutado, murió", "leído del historial, leído del historial, ejecutado"],
  ],
  quote: [
    ["", ""],
    ["en curso", ""],
    ["murió", ""],
    ["murió", ""],
    ["murió", "en curso"],
    ["murió", "ejecutado"],
    ["murió", "ejecutado"],
    ["murió", "ejecutado, en curso"],
    ["murió", "ejecutado, ejecutado, en curso"],
    ["murió", "ejecutado, ejecutado, ejecutado"],
  ],
  reminder: [
    ["", ""],
    ["en curso", ""],
    ["ejecutado, en curso", ""],
    ["ejecutado, ejecutado, en curso", ""],
    ["ejecutado, ejecutado, murió", ""],
    ["ejecutado, ejecutado, murió", ""],
    ["ejecutado, ejecutado, murió", "-, -, en curso"],
    ["ejecutado, ejecutado, murió", "-, -, ejecutado"],
    ["ejecutado, ejecutado, murió", "leído del historial, -, ejecutado"],
    ["ejecutado, ejecutado, murió", "leído del historial, leído del historial, ejecutado"],
    ["ejecutado, ejecutado, murió", "leído del historial, leído del historial, ejecutado"],
    ["ejecutado, ejecutado, murió", "leído del historial, leído del historial, ejecutado"],
  ],
};
const crashedAt = { wait: 3, quote: 2, reminder: 4 };

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const back = (page: Page) => button(page, s.back);
const simulator = (page: Page) => page.getByRole("group", { name: s.label });
const narration = (page: Page) => page.locator("[aria-live=polite]");
const question = (page: Page) => page.getByRole("group", { name: /^Cuando arranque el Worker B/ });
const moments = (page: Page) => page.getByRole("group", { name: "¿Cuándo muere el Worker?" });

// Every button that can be pressed, apart from the ones in the history.
const buttons = (page: Page) => simulator(page).getByRole("button");

// On a phone, each line of the code that does not fit goes on below, further
// in than it starts, beside its marks and inside the panel: the rows of each
// line, the marks left of its code, and the coloured line behind all its rows.
const phoneCode = (page: Page) =>
  page.locator("pre code > span").evaluateAll((lines) =>
    lines.map((line) => {
      const code = line.querySelector("span[style*='--indent']")!;
      const pre = line.closest("pre")!;
      const rows: { text: string; left: number }[] = [];
      let top = -Infinity;
      const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      for (let text = walker.nextNode(); text; text = walker.nextNode())
        for (let index = 0; index < text.textContent!.length; index++) {
          const range = document.createRange();
          range.setStart(text, index);
          range.setEnd(text, index + 1);
          const rect = range.getClientRects()[0];
          if (!rect) continue;
          if (rect.top - top > 4) rows.push({ text: "", left: Math.round(rect.left) });
          top = rect.top;
          rows[rows.length - 1].text += text.textContent![index];
        }
      const box = line.getBoundingClientRect();
      const codeBox = code.getBoundingClientRect();
      return {
        rows: rows.map(({ text }) => text),
        further: rows.slice(1).every(({ left }) => left > rows[0].left + 8),
        marks: [...line.querySelectorAll("svg")].every(
          (mark) => mark.getBoundingClientRect().right <= rows[0].left,
        ),
        inside: codeBox.right <= pre.getBoundingClientRect().right && pre.scrollWidth <= pre.clientWidth,
        behind: box.top <= codeBox.top && box.bottom >= codeBox.bottom,
      };
    }),
  );

// Reads the marks next to the code, one list for each Worker.
const marksOf = (page: Page) =>
  page.locator("pre code > span").evaluateAll((lines) =>
    ["A", "B"].map((name) =>
      lines
        .slice(1, 4)
        .map(
          (line) =>
            line
              .querySelector(`svg[role=img][aria-label^="Worker ${name}: "]`)
              ?.getAttribute("aria-label")
              ?.slice(10) ?? "-",
        )
        .join(", ")
        .replace(/(, -|^-)+$/, ""),
    ),
  );

// Starting scrolls smoothly: waits until the story is at the top, and still.
const topOf = (page: Page) =>
  narration(page).evaluate((element) => element.getBoundingClientRect().top);
async function arrive(page: Page) {
  let before = Infinity;
  await expect
    .poll(
      async () => {
        const now = await topOf(page);
        const still = now === before && now < 30;
        before = now;
        return still;
      },
      { intervals: [100] },
    )
    .toBe(true);
}

// The simulator, with what the last press put in motion.
const stage = (page: Page) => page.locator("[data-kind]");
const token = (page: Page) => stage(page).locator("> code");

// Reads the saved section as plain rows.
const rows = (page: Page) =>
  page.locator("tbody tr").evaluateAll((elements) =>
    elements.map((row) => {
      const [id, event, state] = row.querySelectorAll("td");
      const type = event.querySelector(":scope > div code");
      return type
        ? [id.textContent, event.querySelector("span")?.textContent, type.textContent, state.textContent]
        : [event.textContent, state.textContent];
    }),
  );

const label = { Started: "Iniciado", Scheduled: "Programado", Completed: "Completado", Fired: "Cumplido" };

function expectedRows(crash: Crash, step: Step) {
  const events: { id: number; type: string; activity?: string }[] = histories[crash];
  const saved = events.slice(0, step.saved).map(({ id, type, activity }) => {
    const text = s.events[(activity ? `${type} ${activity}` : type) as keyof typeof s.events];
    const state = Object.entries(label).find(([suffix]) => type.endsWith(suffix))?.[1];
    return [String(id), text, type, id === step.reading ? "Se lee ahora" : state];
  });
  return step.pending ? [...saved, step.pending] : saved;
}

for (const crash of crashes) {
  test(`tells the recorded story when the crash is "${crash}"`, async ({ page }) => {
    const steps = scenarios[crash];
    expect(s.stories[crash]).toHaveLength(steps.length);

    await page.goto(at(crash, 0));
    for (const [index, step] of steps.entries()) {
      if (index === 1) await button(page, s.showAll).click();
      if (index === crashedAt[crash]) {
        // The question takes the place of the button: nothing else goes on.
        await expect(buttons(page)).toHaveText(["Sí", "No", s.back]);
        await button(page, "No").click();
      }

      await expect(narration(page)).toContainText(s.stories[crash][index]);
      await expect(page.getByText(`Paso ${index} de ${steps.length - 1}`)).toBeVisible();
      await expect(simulator(page).getByText(step.status, { exact: true })).toBeVisible();
      // Running and reading a saved result do not look the same.
      await expect(page.locator("[data-active]")).toHaveText(step.line ? [code[step.line]] : []);
      if (step.line)
        await expect(page.locator("[data-active]")).toHaveAttribute(
          "data-active",
          step.reading ? "read" : "new",
        );
      expect(await marksOf(page)).toEqual(marks[crash][index]);
      const value = "quote = 'quote-17'";
      const empty = step.status === "Sin Worker" ? "se perdió" : "nada todavía";
      await expect(page.getByText("Memoria:")).toHaveText(
        `Memoria: ${step.quote === "known" ? `${value} del Event 7` : step.quote ? `${value} se perdió` : empty}`,
      );
      await expect(page.locator("s")).toHaveText(step.quote === "lost" ? [value] : []);
      await expect(token(page)).toHaveText(step.flight ? ["'quote-17'"] : []);
      if (step.flight) await expect(stage(page)).toHaveAttribute("data-flight", step.flight);
      expect(await rows(page)).toEqual(expectedRows(crash, step));
      await expect(page.locator("tr[data-reading=true] td:first-child")).toHaveText(
        step.reading ? [String(step.reading)] : [],
      );

      // One way forward, and what it will cause is said before pressing it.
      await expect(buttons(page)).toHaveText(index ? [step.press, s.back] : [step.press]);
      if (step.hint)
        await expect(button(page, step.press)).toHaveAccessibleDescription(
          (index === crashedAt[crash] ? "Tu predicción: no. " : "") + step.hint,
        );
      if (index < steps.length - 1) await button(page, step.press).click();
    }
  });
}

// Goes through a whole crash, from step 0 to its result.
async function run(page: Page, crash: Crash) {
  const steps = scenarios[crash];
  for (const [step, { press }] of steps.slice(0, -1).entries()) {
    await expect(page.getByText(`Paso ${step} de`)).toBeVisible();
    // The result is not given away before the end.
    await expect(moments(page).locator("label", { has: page.locator(":checked") })).toContainText(
      "Sin probar",
    );
    if (step === crashedAt[crash]) await button(page, "Sí").click();
    await button(page, press).click();
  }
  await expect(page.getByText(`Paso ${steps.length - 1} de`)).toBeVisible();
}

test("each run leaves its result, and after the last one comes the explanation", async ({
  page,
}) => {
  await page.goto(practice);
  const results = moments(page).locator("small");
  const explanation = simulator(page).getByRole("link", { name: "Leer la explicación" });
  await expect(moments(page).getByRole("radio", { checked: true })).toHaveAccessibleName(
    /^Durante la espera/,
  );
  const untried = "Sin probar";
  await expect(results).toHaveText([untried, untried, untried]);

  // Out of order: the button offers what is left, not simply the next one.
  await moments(page).getByRole("radio", { name: "Durante createQuote" }).check();
  await run(page, "quote");
  await expect(results).toHaveText([untried, "createQuote: 2 veces", untried]);
  await expect(explanation).toHaveCount(0);

  await moments(page).getByRole("radio", { name: "Durante la espera" }).check();
  await run(page, "wait");
  await expect(results).toHaveText(["Nada se repitió", "createQuote: 2 veces", untried]);
  await button(page, "Probar la caída durante remindCustomer").click();

  // The next run starts clean, and what was learned stays.
  await expect(page).toHaveURL(/crash=reminder&step=0$/);
  await expect(narration(page)).toHaveText(s.stories.reminder[0]);
  await run(page, "reminder");
  const all = ["Nada se repitió", "createQuote: 2 veces", "remindCustomer: 2 veces"];
  await expect(results).toHaveText(all);
  await expect(buttons(page)).toHaveText([s.back]);
  await expect(explanation).toBeFocused();
  await expect(explanation).toHaveAccessibleDescription(
    "Compara los tres resultados: es el mismo código y cambia qué se repite.",
  );

  // Reading the explanation and coming back keeps them.
  await explanation.click();
  await expect(page).toHaveURL(/\/es\/learn\/durable-execution\/explanation\/$/);
  await page.getByRole("link", { name: "Volver a la práctica" }).click();
  await expect(results).toHaveText(all);

  // A shared link to the end has its result too.
  await page.goto(at("quote", 9));
  await expect(results).toHaveText([untried, "createQuote: 2 veces", untried]);
});

test("going back only rewinds: it never changes the crash", async ({ page }) => {
  await page.goto(at("quote", 3));
  await back(page).click();
  await expect(question(page)).toBeVisible();
  await button(page, "Sí").click();
  await expect(page.getByText("Tu predicción: sí.")).toBeVisible();

  // Before the crash, Worker A is alive again and can only be killed.
  await back(page).click();
  await expect(page).toHaveURL(/\?crash=quote&step=1$/);
  await expect(page.getByText("Paso 1 de 9")).toBeVisible();
  await expect(page.getByText(A)).toBeVisible();
  await expect(buttons(page)).toHaveText([kill.press, s.back]);
  await expect(back(page)).toBeVisible();

  // The prediction is still there.
  await button(page, kill.press).click();
  await expect(question(page)).toHaveCount(0);
  await expect(page.getByText("Tu predicción: sí.")).toBeVisible();

  await back(page).click();
  await back(page).click();
  await expect(page.getByText("Paso 0 de 9")).toBeVisible();
  await expect(back(page)).toHaveCount(0);
  await expect(button(page, ready.press)).toBeFocused();
});

test("choosing another moment starts another repair", async ({ page }) => {
  await page.goto(at("wait", 3));
  await button(page, "No").click();
  await moments(page).getByRole("radio", { name: "Durante createQuote" }).check();
  await expect(page).toHaveURL(/\?crash=quote&step=0$/);
  await button(page, ready.press).click();
  await button(page, kill.press).click();
  await expect(question(page)).toBeVisible();
});

test.describe("prediction", () => {
  for (const [crash, activity, right] of [
    ["quote", "createQuote", "Sí"],
    ["wait", "createQuote", "No"],
    ["reminder", "remindCustomer", "Sí"],
  ] as const) {
    test(`is judged after a crash in "${crash}"`, async ({ page }) => {
      const verdict = narration(page).locator("strong");
      for (const answer of ["Sí", "No"]) {
        const step = crashedAt[crash];
        await page.goto(at(crash, step));
        await expect(question(page)).toHaveAccessibleName(
          `Cuando arranque el Worker B, ¿${activity} se ejecutará otra vez?`,
        );
        await button(page, answer).click();
        await expect(verdict).toHaveCount(0);
        await button(page, scenarios[crash][step].press).click();
        await expect(verdict).toHaveCount(0);
        await button(page, start.press).click();
        await expect(verdict).toHaveText(answer === right ? "Acertaste." : "No fue así.");
        await button(page, scenarios[crash][step + 2].press).click();
        await expect(verdict).toHaveCount(0);
      }

      // Nobody is judged without an answer.
      await page.goto(at(crash, crashedAt[crash] + 2));
      await expect(narration(page)).toHaveText(s.stories[crash][crashedAt[crash] + 2]);
    });
  }
});

test("the keyboard alone goes through a crash", async ({ page }) => {
  await page.goto(at("wait", 2));
  await button(page, kill.press).focus();
  await page.keyboard.press("Enter");
  await expect(question(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(button(page, "Dejar pasar los 3 días")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, start.press)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, follow.press)).toBeFocused();

  // Going back keeps the focus where it was.
  await back(page).focus();
  await page.keyboard.press("Enter");
  await expect(back(page)).toBeFocused();
});

test("opening the page does not take the focus", async ({ page }) => {
  await page.goto(at("wait", 3));
  await expect(question(page)).toBeVisible();
  await expect(page.locator("body")).toBeFocused();

  await page.goto(practice);
  // Choosing needs JavaScript: by then, the page had its chance to move the focus.
  const other = moments(page).getByRole("radio", { name: "Durante createQuote" });
  await other.check();
  await expect(page).toHaveURL(/crash=quote/);
  await expect(other).toBeFocused();
  await page.goto(practice, { waitUntil: "networkidle" });
  await expect(page.locator("body")).toBeFocused();
});

// One test for each width: every run at five widths takes more time than a
// mutation run gives one test.
for (const path of [practice, practice.replace("es", "en")])
  for (const width of [320, 375, 840, 1280, 1440])
    test(`${path} keeps the saved section still during every run, at ${width} px`, async ({
      page,
    }) => {
      const top = () =>
        page.locator("table").evaluate((table) => table.getBoundingClientRect().top + scrollY);
      // "Yes", or the only button that goes on.
      const forward = page.getByRole("group", { name: /^Simula/ }).getByRole("button").first();
      const presses = Object.values(scenarios).flat().length + crashes.length - 1;

      // Only where things end up matters here.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const start = await top();
      for (let press = 0; press < presses; press++) {
        await forward.click();
        // One pixel of tolerance: fonts round differently.
        expect(Math.abs((await top()) - start), page.url()).toBeLessThanOrEqual(1);
      }
      // All three runs, to the very end.
      await expect(page).toHaveURL(/crash=reminder&step=11$/);
    });

test("on a phone, the story, the code and the history are seen together", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(practice);
  await button(page, ready.press).click();
  await arrive(page);
  await button(page, "Dejar que createQuote termine").click();
  await button(page, kill.press).click();
  await button(page, "No").click();
  for (const press of ["Dejar pasar los 3 días", start.press]) await button(page, press).click();

  // From top to bottom, with nothing over what matters.
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
  const parts = ["[aria-live=polite]", "pre", "tr[data-reading=true]"];
  const tops = [];
  for (const part of parts) {
    const { y, height } = await box(part);
    tops.push(y, y + height);
  }
  const { y } = (await button(page, follow.press).boundingBox())!;
  tops.push(y);
  expect(tops).toEqual(tops.toSorted((one, other) => one - other));
  expect(tops[0]).toBeGreaterThanOrEqual(0);
  expect(y).toBeLessThan(844);
});

// Every animation that has not finished, by name, with when it starts.
const motion = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((animation) => animation instanceof CSSAnimation)
      .map((animation) => {
        animation.pause();
        const { target } = animation.effect as KeyframeEffect;
        return {
          name: animation.animationName.replace(/^.*__/, ""),
          delay: Number(animation.effect!.getTiming().delay),
          of: target?.getAttribute("data-mark") ?? target?.querySelector("td")?.textContent,
        };
      }),
  );

test.describe("motion", () => {
  test("the value goes down when it is saved, and only then comes up", async ({ page }) => {
    await page.goto(at("wait", 1));
    await button(page, "Dejar que createQuote termine").click();
    const all = await motion(page);
    const when = (of: string) => all.find((animation) => animation.of === of)!.delay;
    expect(all.filter(({ of }) => !of).length).toBeGreaterThan(0);
    // Saved, and then the code goes on.
    expect(when("7")).toBe(when("ran"));
    expect(when("now")).toBeGreaterThan(when("ran"));
    expect(when("11")).toBeGreaterThan(when("7"));
    // What was already there stays still.
    expect(all.filter(({ of }) => of === "1" || of === "5")).toEqual([]);

    // The path starts at the call, stops at the Event and ends in memory.
    const path = await token(page).evaluate((element) => {
      const root = element.parentElement!.getBoundingClientRect();
      const style = getComputedStyle(element);
      return ["source", "stored", "memory"].map((stop) => {
        const { left, top } = document
          .querySelector(`[data-stop=${stop}]`)!
          .getBoundingClientRect();
        const [x, y] = style.getPropertyValue(`--${stop}`).split(" ").map(parseFloat);
        return [Math.round(x + root.left - left), Math.round(y + root.top - top)];
      });
    });
    expect(path.flat().every((distance) => Math.abs(distance) <= 1)).toBe(true);
  });

  test("a new Worker only reads: nothing goes down", async ({ page }) => {
    await page.goto(at("wait", 4));
    await button(page, start.press).click();
    await expect(stage(page)).toHaveAttribute("data-flight", "recall");
    const all = await motion(page);
    expect(all.filter(({ of }) => of).map(({ of }) => of)).toEqual(["read"]);
  });

  test("the crash moves nothing that was saved", async ({ page }) => {
    await page.goto(at("wait", 2));
    await button(page, kill.press).click();
    await expect(page.locator("[data-mark=died][data-new]")).toHaveCount(1);
    await expect(page.locator("tr[data-new]")).toHaveCount(0);
  });

  test("an attempt arrives after what the code does", async ({ page }) => {
    await page.goto(at("quote", 2));
    await button(page, "Sí").click();
    // Answering is not a step: nothing moves.
    await expect(stage(page)).not.toHaveAttribute("data-moving");
    await button(page, "Dejar pasar los 10 segundos").click();
    await expect(page.locator("tr[data-new]")).toHaveText([/intento 2/]);
    await expect(page.locator("tr[data-new]")).toHaveAttribute("data-new", "next");
  });

  test("only a press that goes forward moves anything", async ({ page }) => {
    const still = async () => {
      await expect(stage(page)).not.toHaveAttribute("data-moving");
      await expect(page.locator("[data-new]")).toHaveCount(0);
      await expect(token(page)).toHaveCount(0);
    };
    await page.goto(at("wait", 2));
    await still();
    await back(page).click();
    await still();
    await button(page, "Dejar que createQuote termine").click();
    await expect(stage(page)).toHaveAttribute("data-moving");
    await expect(page.locator("tr[data-new=saved]")).toHaveCount(1);
    await expect(page.locator("tr[data-new=next]")).toHaveCount(1);
    // Rows that are asked for were already there.
    await button(page, s.showAll).click();
    await still();
    await button(page, kill.press).click();
    await moments(page).getByRole("radio", { name: "Durante createQuote" }).check();
    await still();
    await button(page, ready.press).click();
    await back(page).click();
    await still();
  });

  test("with reduced motion, each step is simply there", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(practice);
    await page.evaluate(() => scrollTo(0, 0));
    await button(page, ready.press).click();
    // No smooth scrolling either.
    expect(await topOf(page)).toBeLessThan(30);
    await button(page, "Dejar que createQuote termine").click();
    expect(await motion(page)).toEqual([]);
    await expect(token(page)).toBeHidden();
    await expect(page.getByText("Memoria:")).toContainText("quote-17");
  });
});

test("starting brings the code and the history into view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(practice);
  expect(await topOf(page)).toBeGreaterThan(100);
  await button(page, ready.press).click();
  // Not at once: the reader sees where the page goes.
  expect(await topOf(page)).toBeGreaterThan(30);
  await arrive(page);
  await expect(page.locator("tbody tr").last()).toBeInViewport({ ratio: 1 });

  // After that, the page stays where the reader left it.
  await page.evaluate(() => scrollBy({ top: -60, behavior: "instant" }));
  const left = await topOf(page);
  await button(page, "Dejar que createQuote termine").click();
  expect(await topOf(page)).toBe(left);
});

test("hides internal Events until asked", async ({ page }) => {
  await page.goto(at("wait", 8));
  // The step comes from the address once the page runs: the rows are read after that.
  await expect(page.getByText("Paso 8 de 8")).toBeVisible();
  const ids = () => page.locator("tbody td:first-child").allTextContents();
  expect(await ids()).toEqual(["1", "5", "7", "11", "12", "16", "18", "22"]);
  await expect(page.getByText("Se muestran 8 de 22 Events. Mostrar todos")).toBeVisible();

  await button(page, s.showAll).click();
  expect(await ids()).toHaveLength(22);
  await expect(page.getByText("Se muestran 22 de 22 Events.")).toBeVisible();

  await button(page, s.showMain).click();
  expect(await ids()).toHaveLength(8);
});

test("starts at step 0 with nothing done, and ignores a broken URL", async ({ page }) => {
  for (const query of [
    "",
    "?crash=nope&step=1",
    "?crash=toString&step=1",
    "?crash=none&step=1",
    "?crash=wait&step=9",
  ]) {
    await page.goto(practice + query);
    await expect(narration(page)).toHaveText(s.stories.wait[0]);
    await expect(page.getByText("Paso 0 de 8")).toBeVisible();
    await expect(page.getByText(s.emptyHistory)).toBeVisible();
    await expect(button(page, s.showAll)).toHaveCount(0);
  }
  await button(page, ready.press).click();
  await expect(page.getByText(s.emptyHistory)).toHaveCount(0);

  await page.goto(at("reminder", 11));
  await expect(page.getByText("Paso 11 de 11")).toBeVisible();
});

test("puts the process next to the story, and looks empty without a Worker", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(at("wait", 2));
  const left = async (selector: string) => (await page.locator(selector).boundingBox())?.x ?? NaN;
  expect(await left("[role=group] pre")).toBeGreaterThan((await left("[aria-live=polite]")) + 400);

  const process = page.locator("[data-empty]");
  await expect(process).toHaveCSS("border-left-style", "solid");
  await button(page, kill.press).click();
  await expect(process).toHaveCSS("border-left-style", "dashed");
});

test("the prediction is not asked again once Worker B retries", async ({ page }) => {
  await page.goto(at("reminder", 6));
  await expect(page.getByText("Worker B, reintentando")).toBeVisible();
  await expect(button(page, s.back)).toBeVisible();
  await expect(button(page, s.yes)).toHaveCount(0);
});

test("speaks English too", async ({ page }) => {
  await page.goto("/en/learn/durable-execution/practice/?crash=reminder&step=6");
  await expect(narration(page)).toHaveText(en.simulator.stories.reminder[6]);
  await expect(page.getByText("Worker B, retrying")).toBeVisible();
  await expect(page.getByText("remindCustomer, attempt 2")).toBeVisible();
  await expect(page.getByText("Step 6 of 11")).toBeVisible();
  for (const crash of crashes)
    expect(en.simulator.stories[crash]).toHaveLength(scenarios[crash].length);
});

test("sets names of code in the code font", async ({ page }) => {
  await page.goto(at("quote", 4));
  await expect(narration(page).locator("code")).toHaveText(["createQuote"]);
  // Long names wrap between words, never inside one.
  await expect(page.locator("tbody div code").first()).toHaveJSProperty(
    "innerHTML",
    "Workflow<wbr>Execution<wbr>Started",
  );
});

// A number stays with what it counts: a no-break space, as wide as a space.
test("keeps a wait with its number, in what it says, on its button and in its Events", async ({
  page,
}) => {
  const nbsp = "\u00a0";
  await page.goto(at("wait", 3));
  await button(page, "No").click();
  expect(await buttons(page).first().textContent()).toBe(`Dejar pasar los 3${nbsp}días`);
  expect(await page.locator("p[id$=-hint]").textContent()).toBe(
    `Tu predicción: no. Los 3${nbsp}días los cuenta el servicio, no el Worker.`,
  );
  await page.goto(at("wait", 4));
  // The step comes from the address once the page runs: it is read after that.
  await expect(page.getByText("Paso 4 de 8")).toBeVisible();
  expect(await narration(page).textContent()).toBe(
    `Pasaron los 3${nbsp}días y el Timer venció, sin ningún Worker encendido.`,
  );
  const said = (type: string) =>
    page.locator("tbody tr", { hasText: type }).locator("div > span").first().textContent();
  expect(await said("TimerStarted")).toBe(`Empezó la espera de 3${nbsp}días`);
  expect(await said("TimerFired")).toBe(`Pasaron los 3${nbsp}días`);
  await page.goto(at("quote", 2));
  await button(page, "No").click();
  expect(await buttons(page).first().textContent()).toBe(`Dejar pasar los 10${nbsp}segundos`);
});

test("shows the value each Event keeps, as it was recorded", async ({ page }) => {
  await page.goto(at("wait", 8));
  const kept = histories.wait.filter((event) => "result" in event);
  expect(kept.map(({ id, result }) => [id, result])).toEqual([[7, "quote-17"]]);
  await expect(page.locator("tr", { hasText: "Resultado:" })).toHaveText([
    /^7El presupuesto quedó listo.*Resultado: 'quote-17'Completado$/,
  ]);
});

test("says what each mark next to the code means", async ({ page }) => {
  await page.goto(practice);
  const legend = page.locator("span:has(> [data-mark][aria-hidden])");
  await expect(legend).toHaveText(["en curso", "ejecutado", "leído del historial", "murió"]);
  // Each one with its own shape.
  const drawings = await legend.locator("svg").evaluateAll((all) => all.map((svg) => svg.innerHTML));
  expect(new Set(drawings).size).toBe(4);
});

test("gives each state its own icon", async ({ page }) => {
  await page.goto(at("wait", 7));
  // The step comes from the address once the page runs: the rows are read after that.
  await expect(page.getByText("Paso 7 de 8")).toBeVisible();
  const icons = await page.locator("tbody svg").evaluateAll((elements) =>
    elements.map((icon) => [
      icon.querySelector("circle")?.getAttribute("fill"),
      icon.querySelector("circle")?.getAttribute("stroke-dasharray"),
      ...[...icon.querySelectorAll("path")].map((shape) => shape.getAttribute("fill")),
    ]),
  );
  const started = ["none", null, "currentColor"];
  const scheduled = ["none", null];
  const closed = ["currentColor", null, "none"];
  expect(icons).toEqual([
    started,
    scheduled,
    closed,
    started,
    closed,
    scheduled,
    ["none", "3 2.3"],
  ]);
});

test("can be read as text", async ({ page }) => {
  await page.goto(practice);
  const transcript = page.getByRole("group").filter({ hasText: s.transcript });
  await transcript.getByText(s.transcript).click();
  await expect(transcript.getByRole("listitem")).toHaveText(s.stories.wait);
  await moments(page).getByRole("radio", { name: "Durante remindCustomer" }).check();
  await expect(transcript.getByRole("listitem")).toHaveText(s.stories.reminder);
});

test("on a phone, a line of the Workflow that does not fit goes on below, beside its marks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(at("quote", 6));
  // The page is first the one of step 0: its lines are read once it shows the
  // step asked for. The marks of both Workers are still there.
  await expect.poll(() => marksOf(page)).toEqual(["murió", "ejecutado"]);
  const lines = await phoneCode(page);
  expect(lines.map(({ rows }) => rows.join(""))).toEqual(code);
  expect(lines[1].rows).toEqual(["  const quote = ", "await createQuote(", "id);"]);
  for (const line of lines.filter(({ rows }) => rows.length > 1)) expect(line.further).toBe(true);
  expect(lines.every(({ marks, inside, behind }) => marks && inside && behind)).toBe(true);
  // And the coloured line.
  await expect(page.locator("[data-active]")).toHaveCount(1);
});
