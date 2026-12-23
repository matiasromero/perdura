import type { Locator, Page } from "@playwright/test";
import { lessons } from "../src/content/path";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import quote from "../src/simulator/histories/quote.json";
import reminder from "../src/simulator/histories/reminder.json";
import wait from "../src/simulator/histories/wait.json";
import { buttons, events, memory, results, said, shows } from "./story";
import { expect, forget, phoneCode, test } from "./test";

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
const replaying = "Worker B, en replay";

const ready: Step = {
  status: "Worker A, esperando",
  saved: 0,
  press: "Iniciar la reparación",
  hint: "El servicio le da el trabajo al Worker A.",
};
const runningQuote: Step = {
  status: A,
  line: 1,
  saved: 5,
  pending: ["createQuote, intento 1", "En curso"],
  press: "Dejar que createQuote termine",
};
const waiting: Step = {
  status: "Worker A, esperando",
  line: 2,
  saved: 11,
  quote: "known",
  press: "Dejar pasar los 3 días",
};
const runningReminder: Step = {
  status: A,
  line: 3,
  saved: 16,
  pending: ["remindCustomer, intento 1", "En curso"],
  quote: "known",
  press: "Dejar que remindCustomer termine",
};
const kill = {
  press: "Matar el Worker A",
  hint: "El Worker A deja de ejecutar el código y pierde su memoria.",
};
const down = { status: "Sin Worker" };
const start = {
  press: "Iniciar el Worker B",
  hint: "El Worker B le pide al servicio el trabajo pendiente.",
};
// The name of each press is where the code gets to.
const toWait = "Dejar que el código llegue a la espera";
const toReminder = "Dejar que el código llegue a remindCustomer";
const replay = (line: number, reading: number, saved: number, press: string): Step => ({
  status: replaying,
  line,
  saved,
  reading,
  quote: "known",
  press,
});
const done = { status: "Terminado", saved: 22, quote: "known" as const };

// An Activity cut off: the timeout, attempt 2 and, at last, a saved result.
const cut = (activity: string, saved: number, quote?: "lost", flight?: "save"): Step[] => [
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
  {
    status: "Worker B, esperando",
    saved: saved + 2,
    flight,
    press: "Dejar que el Worker B retome el Workflow",
  },
];

const scenarios: Record<Crash, Step[]> = {
  wait: [
    ready,
    runningQuote,
    { ...waiting, ...kill, flight: "save recall" },
    { ...down, quote: "lost", saved: 11, press: "Dejar pasar los 3 días" },
    { ...down, quote: "lost", saved: 13, ...start },
    { ...replay(1, 7, 14, toWait), flight: "recall" },
    replay(2, 12, 14, toReminder),
    { ...runningReminder, status: B },
    { ...done, press: "Probar la caída durante createQuote" },
  ],
  quote: [
    ready,
    { ...runningQuote, ...kill },
    ...cut("createQuote", 5, undefined, "save"),
    { ...replay(1, 7, 9, toWait), flight: "recall" },
    { ...waiting, status: "Worker B, esperando" },
    { ...runningReminder, status: B },
    { ...done, press: "Probar la caída durante remindCustomer" },
  ],
  reminder: [
    ready,
    runningQuote,
    { ...waiting, flight: "save recall" },
    { ...runningReminder, ...kill },
    ...cut("remindCustomer", 16, "lost"),
    { ...replay(1, 7, 20, toWait), flight: "recall" },
    replay(2, 12, 20, toReminder),
    replay(3, 18, 20, "Dejar que el código termine"),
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
// What can be answered then. Two steps later, Worker B starts and it is known.
const answers: Record<Crash, string[]> = {
  wait: ["Nada", "createQuote", "createQuote y la espera"],
  quote: ["Nada: ya estaba pedido", "createQuote", "Nada: termina con error"],
  reminder: ["createQuote y remindCustomer", "Nada: ya estaba pedido", "remindCustomer"],
};

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const back = (page: Page) => button(page, s.back);
const simulator = (page: Page) => page.getByRole("group", { name: s.label });
const narration = (page: Page) => page.locator("[aria-live=polite]");
const question = (page: Page) => page.getByRole("group", { name: /^Cuando arranque el Worker B/ });
const moments = (page: Page) => page.getByRole("group", { name: "¿Cuándo muere el Worker?" });
// The line over the story, that says which of the three this is.
const run = (page: Page) => page.getByText(/^Caída \d de 3:/).filter({ visible: true });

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

// The word at the end of each line whose mark changed, and of the one that is read.
const wordsOf = (page: Page) =>
  page
    .locator("pre code > span")
    .evaluateAll((lines) =>
      lines
        .slice(1, 4)
        .map(
          (line) =>
            line.querySelector<HTMLElement>("[data-word]:not([data-soon])")?.dataset.word ?? "",
        ),
    );

function expectedWords(crash: Crash, index: number) {
  const { line, reading } = scenarios[crash][index];
  const did = (at: number) => marks[crash][at].map((worker) => worker.split(", "));
  return [0, 1, 2].map((at) => {
    const mark = index
      ? did(index).find((worker, who) => /\w/.test(worker[at] ?? "") && worker[at] !== did(index - 1)[who][at])?.[at]
      : "";
    return (reading && line === at + 1) || mark === "leído del historial" ? "leído" : (mark ?? "");
  });
}

// Starting scrolls smoothly: waits until the line of the choice, with its story
// below, is at the top, and still.
const topOf = (page: Page) => run(page).evaluate((element) => element.getBoundingClientRect().top);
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

// Presses a control, and says where the page is right after. The reader has to see
// where it goes, so it is not there yet. Asked inside the page: on a busy machine,
// it would have arrived before a question from here.
const leaving = (control: Locator) =>
  control.evaluate(async (element: HTMLElement) => {
    element.click();
    await new Promise((drawn) => setTimeout(drawn));
    return scrollY;
  });

// The simulator, with what the last press put in motion.
const stage = (page: Page) => page.locator("[data-kind]");
const token = (page: Page) => stage(page).locator("> code");

// Reads the saved section as plain rows. The last word is what the step did to it.
const rows = (page: Page) =>
  events(page).evaluateAll((elements) =>
    elements.map((row) => {
      const [id, event, state] = row.querySelectorAll("td");
      const type = event.querySelector(":scope > div code");
      return [
        ...(type
          ? [id.textContent, event.querySelector("span")?.textContent, type.textContent]
          : [event.textContent.replaceAll("\u00a0", " ")]),
        state.querySelector("span")?.textContent,
        state.querySelector("strong")?.textContent ?? "",
      ];
    }),
  );

const label = { Started: "Iniciado", Scheduled: "Programado", Completed: "Completado", Fired: "Cumplido" };

function expectedRows(crash: Crash, index: number) {
  const step = scenarios[crash][index];
  const before = scenarios[crash][index - 1];
  const all: { id: number; type: string; activity?: string }[] = histories[crash];
  const saved = all.slice(0, step.saved).map(({ id, type, activity }) => {
    const text = s.events[(activity ? `${type} ${activity}` : type) as keyof typeof s.events];
    const state = Object.entries(label).find(([suffix]) => type.endsWith(suffix))?.[1];
    return [
      String(id),
      text,
      type,
      id === step.reading ? "Se lee ahora" : state,
      before && id > before.saved ? "Nuevo" : "",
    ];
  });
  if (!step.pending) return saved;
  const [attempt, state] = step.pending;
  return [...saved, [`Sin Event todavía: ${attempt}`, state, ""]];
}

// The phrase beside the title of the history, with all its Events in sight.
function expectedNews(crash: Crash, index: number) {
  const { saved, reading } = scenarios[crash][index];
  const first = scenarios[crash][index - 1].saved + 1;
  const brought = [
    "",
    `Nuevo: Event ${saved}`,
    `Nuevos: Events ${first} y ${saved}`,
    `Nuevos: Events ${first} a ${saved}`,
  ][Math.min(saved - first + 1, 3)];
  const read = reading ? `Se lee el Event ${reading}` : "";
  return [brought, read].filter(Boolean).join(". ") || "Sin Events nuevos";
}

for (const crash of crashes) {
  test(`tells the recorded story when the crash is "${crash}"`, async ({ page }) => {
    const steps = scenarios[crash];
    const asked = crashedAt[crash];
    const [answer] = answers[crash];
    const { verdict } = s.predictions[crash].answers[0];
    expect(s.stories[crash]).toHaveLength(steps.length);

    await page.goto(at(crash, 0));
    for (const [index, step] of steps.entries()) {
      if (index === 1) await button(page, s.showAll).click();
      if (index === asked) {
        // The question takes the place of the button: nothing else goes on.
        await expect(buttons(page)).toHaveText([...answers[crash], s.previous]);
        await button(page, answer).click();
      }

      // The step, whole, is what a screen reader says.
      const end = index === steps.length - 1 ? "Resultados: 1 de 3." : "";
      const told = said(s.stories[crash][index], index === asked + 2 ? verdict : undefined);
      await expect(narration(page)).toHaveText(
        `Paso ${index} de ${steps.length - 1}. ${told}${end}`,
      );
      await expect(shows(page, index)).toBeVisible();
      const status = simulator(page).getByText(step.status, { exact: true });
      await expect(status).toBeVisible();
      // In a box, when the step changed it.
      const changed = index > 0 && step.status !== steps[index - 1].status;
      await expect(status.and(page.locator("[data-fresh]"))).toHaveCount(changed ? 1 : 0);
      // Running, waiting and reading a saved result do not look the same.
      await expect(page.locator("[data-active] > :nth-child(3)")).toHaveText(
        step.line ? [code[step.line]] : [],
      );
      if (step.line)
        await expect(page.locator("[data-active]")).toHaveAttribute(
          "data-active",
          step.reading ? "read" : step.line === 2 ? "wait" : "new",
        );
      expect(await marksOf(page)).toEqual(marks[crash][index]);
      const words = expectedWords(crash, index);
      expect(await wordsOf(page)).toEqual(words);
      const value = "quote = 'quote-17'";
      // Lost, only if there was something to lose.
      await expect(memory(page)).toHaveText(
        `Memoria: ${step.quote === "known" ? `${value} del Event 7` : step.quote ? `${value} se perdió` : "nada todavía"}`,
      );
      await expect(page.locator("s")).toHaveText(step.quote === "lost" ? [value] : []);
      await expect(token(page)).toHaveText(step.flight ? ["'quote-17'"] : []);
      if (step.flight) await expect(stage(page)).toHaveAttribute("data-flight", step.flight);
      expect(await rows(page)).toEqual(expectedRows(crash, index));
      if (index)
        await expect(page.locator("caption span").last()).toHaveText(expectedNews(crash, index));
      await expect(page.getByRole("table", { name: s.historyTitle, exact: true })).toBeVisible();
      await expect(page.locator("tr[data-reading=true] td:first-child")).toHaveText(
        step.reading ? [String(step.reading)] : [],
      );

      // One way forward, and what it will cause is said before pressing it.
      // What was predicted stays in sight until it is known.
      await expect(buttons(page)).toHaveText(index ? [step.press, s.previous] : [step.press]);
      const predicted = index === asked || index === asked + 1 ? `Predijiste: “${answer}”.` : "";
      const hints = [predicted, step.hint ?? ""].filter(Boolean);
      await expect(button(page, step.press)).toHaveAccessibleDescription(hints.join(" "));
      await expect(page.locator("p[id$=-hint]")).toHaveText(hints.length ? [hints.join("")] : []);
      if (index < steps.length - 1) await button(page, step.press).click();
    }
  });
}

const untried = "Sin probar";

// Goes through a whole crash, from step 0 to its result.
async function finish(page: Page, crash: Crash) {
  const steps = scenarios[crash];
  const last = steps.length - 1;
  for (const [step, { press }] of steps.slice(0, -1).entries()) {
    await expect(shows(page, step)).toBeVisible();
    // The result is not given away before the end.
    await expect(results(page).nth(crashes.indexOf(crash))).toHaveText(untried);
    if (step === crashedAt[crash]) await button(page, answers[crash][0]).click();
    await button(page, press).click();
  }
  await expect(shows(page, last)).toBeVisible();
}

test("each run leaves its result beside the others, and after the last one comes the explanation", async ({
  page,
}) => {
  await page.goto(practice);
  const table = page.getByRole("table", { name: "Resultados" });
  const explanation = simulator(page).getByRole("link", { name: "Leer la explicación" });
  await expect(moments(page).getByRole("radio", { checked: true })).toHaveAccessibleName(
    /^Durante la espera/,
  );
  await expect(results(page)).toHaveText([untried, untried, untried]);
  await expect(table).toHaveCount(0);

  // Out of order: the button offers what is left, not simply the next one.
  await moments(page).getByRole("radio", { name: "Durante createQuote" }).check();
  await finish(page, "quote");
  await expect(results(page)).toHaveText([untried, "createQuote: 2 intentos", untried]);
  // What came of one is as dark as its name, and what nobody tried is not.
  const dark = await results(page).evaluateAll((all) =>
    all.map((one) => getComputedStyle(one).color === getComputedStyle(one.closest("label")!).color),
  );
  expect(dark).toEqual([false, true, false]);
  await expect(table.getByRole("row")).toHaveText([
    "Durante la esperaProbar",
    "Durante createQuotecreateQuote: 2 intentos",
    "Durante remindCustomerProbar",
  ]);
  await expect(table.locator("[aria-current]")).toHaveText(/^Durante createQuote/);
  await expect(button(page, "Probar la caída durante remindCustomer")).toBeVisible();
  await expect(explanation).toHaveCount(0);

  // Any other one starts from its row, with its first button at hand.
  await button(page, "Probar: Durante la espera").click();
  await expect(page).toHaveURL(/crash=wait&step=0$/);
  await expect(button(page, ready.press)).toBeFocused();
  await finish(page, "wait");
  await expect(results(page)).toHaveText(["Nada se repitió", "createQuote: 2 intentos", untried]);
  await button(page, "Probar la caída durante remindCustomer").click();

  // The next run starts clean, and what was learned stays.
  await expect(page).toHaveURL(/crash=reminder&step=0$/);
  await expect(narration(page)).toHaveText(`Paso 0 de 11. ${said(s.stories.reminder[0])}`);
  await finish(page, "reminder");
  await expect(narration(page)).toHaveText(/Resultados: 3 de 3\.$/);
  const all = ["Nada se repitió", "createQuote: 2 intentos", "remindCustomer: 2 intentos"];
  await expect(results(page)).toHaveText(all);
  await expect(table.getByRole("cell")).toHaveText(all);
  await expect(buttons(page)).toHaveText([s.previous]);
  await expect(explanation).toBeFocused();
  // What the three say together.
  await expect(explanation).toHaveAccessibleDescription(
    "Se repite lo que no llegó a guardarse; lo guardado se lee.",
  );

  // Reading the explanation and coming back keeps them.
  await explanation.click();
  await expect(page).toHaveURL(/\/es\/learn\/durable-execution\/explanation\/$/);
  await page.getByRole("link", { name: "Volver a la práctica" }).click();
  await expect(results(page)).toHaveText(all);
});

// The steps of the run, those that were seen as something to choose.
const rail = (page: Page) => page.getByRole("group", { name: "Pasos", exact: true });

test("a step already seen can be shown again, and one to come cannot", async ({ page }) => {
  await page.goto(at("wait", 3));
  const seen = rail(page).getByRole("radio");
  // A link to a step has seen those before it. The crash has its name there too.
  await expect(seen).toHaveCount(4);
  await expect(seen.last()).toHaveAccessibleName("Paso 3, caída");
  await expect(rail(page).locator("> span")).toHaveText(["4", "5", "6", "7", "8"]);

  await rail(page).locator("label").nth(1).click();
  await expect(page).toHaveURL(/crash=wait&step=1$/);
  await expect(narration(page)).toHaveText(`Paso 1 de 8. ${said(s.stories.wait[1])}`);
  // It is only shown: nothing moves, and what was seen stays so.
  await expect(stage(page)).not.toHaveAttribute("data-moving");
  await expect(seen).toHaveCount(4);
  // The keyboard goes through the same ones, and never gets to the fourth.
  await expect(shows(page, 1)).toBeFocused();
  for (const step of [2, 3, 0]) {
    await page.keyboard.press("ArrowRight");
    await expect(shows(page, step)).toBeFocused();
  }

  // From there the run goes on as it did.
  await button(page, ready.press).click();
  await expect(shows(page, 1)).toBeVisible();
  await button(page, "Dejar que createQuote termine").click();
  await button(page, kill.press).click();
  await button(page, "Nada").click();
  await button(page, "Dejar pasar los 3 días").click();
  await expect(shows(page, 4)).toBeVisible();
  await expect(seen).toHaveCount(5);
});

test("the tab keeps how far each run got", async ({ page }) => {
  const seen = rail(page).getByRole("radio");
  // A shared link to the end has its result too.
  await page.goto(at("quote", 9));
  await expect(results(page)).toHaveText([untried, "createQuote: 2 intentos", untried]);
  await page.goto(at("wait", 4));
  await rail(page).locator("label").nth(1).click();
  await page.reload();
  await expect(shows(page, 1)).toBeVisible();
  await expect(seen).toHaveCount(5);
  await expect(results(page)).toHaveText([untried, "createQuote: 2 intentos", untried]);
  // The practice opens at its beginning, as always.
  await page.goto(practice);
  await expect(shows(page, 0)).toBeVisible();
  await expect(seen).toHaveCount(5);
});

test("the tab keeps what was predicted in a run, until it starts again", async ({ page }) => {
  await page.goto(at("quote", crashedAt.quote));
  await button(page, "createQuote").click();
  await page.reload();
  const { say } = s.predictions.quote.answers[1];
  await expect(simulator(page).getByText(`Predijiste: “${say}”.`).filter({ visible: true })).toHaveCount(1);
  await expect(question(page)).toHaveCount(0);
  // The other language knows it too, up to the step that settles it.
  await page.goto(at("quote", crashedAt.quote + 2).replace("/es/", "/en/"));
  const { verdict } = en.simulator.predictions.quote.answers[1];
  await expect(page.getByText(verdict).filter({ visible: true })).toHaveCount(1);

  await page.goto(practice);
  for (const name of ["Durante remindCustomer", "Durante createQuote"])
    await moments(page).getByRole("radio", { name }).check();
  await page.goto(at("quote", crashedAt.quote));
  await expect(question(page)).toBeVisible();
});

test("the link to the practice, from the practice, starts it again", async ({ page }) => {
  await page.goto(at("quote", 2));
  await button(page, "createQuote").click();
  await button(page, "Dejar pasar los 10 segundos").click();
  await page.getByRole("link", { name: "Práctica", exact: true }).click();
  // The page shows what the address says.
  await expect(page).toHaveURL(practice);
  await expect(shows(page, 0)).toBeVisible();
  await expect(moments(page).getByRole("radio", { checked: true })).toHaveAccessibleName(
    /^Durante la espera/,
  );
  // What was answered was about the other crash.
  for (const name of [ready.press, "Dejar que createQuote termine", kill.press])
    await button(page, name).click();
  await expect(question(page)).toBeVisible();
});

test("what the tab kept can be broken, or out of reach", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  const works = async () => {
    await expect(rail(page).getByRole("radio")).toHaveCount(1);
    await expect(results(page)).toHaveText([untried, untried, untried]);
    await button(page, ready.press).click();
    await expect(rail(page).getByRole("radio")).toHaveCount(2);
  };
  await page.goto(practice);
  await works();
  for (const kept of [
    "nope",
    "null",
    "[]",
    '{"crash":null}',
    '{"crash":{"wait":9,"quote":"x","reminder":-1}}',
  ]) {
    await page.evaluate((kept) => sessionStorage.setItem("perdura.runs", kept), kept);
    await page.goto(practice);
    await works();
  }
  await page.addInitScript(() =>
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new DOMException("Denied", "SecurityError");
      },
    }),
  );
  await page.goto(practice);
  await works();
  expect(errors).toEqual([]);
});

test("pressing twice, by habit, does not answer what comes up in the place of the button", async ({
  page,
}) => {
  // All of it in sight: the page stays where it is.
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(at("wait", 2));
  await run(page).evaluate((line) => line.scrollIntoView());
  const { x, y } = (await button(page, kill.press).boundingBox())!;
  await page.mouse.dblclick(x + 20, y + 20);
  // The second press fell on an answer, and all it did was to focus it.
  await expect(button(page, "Nada")).toBeFocused();
  await expect(buttons(page)).toHaveText([...answers.wait, s.previous]);
  // One press does answer.
  await button(page, "Nada").click();
  await expect(question(page)).toHaveCount(0);
});

test("pressing twice, by habit, passes one step, and never the end of a run", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const step of [1, 7]) {
    await page.goto(at("wait", step));
    await run(page).evaluate((line) => line.scrollIntoView());
    await buttons(page).first().dblclick();
    await expect(page).toHaveURL(at("wait", step + 1));
  }
});

// Clicks in a row on what goes on by then, or on the first answer, as a browser
// sends them: which one of the row each says it is, and how long after the last one
// it comes, in ms, which nobody waits for. Tells which ones were stopped.
const clicks = (page: Page, row: [count: number, later: number][]) =>
  page.evaluate(async (row) => {
    const stopped = [];
    let last = performance.now();
    for (const [detail, later] of row) {
      const on = [...document.querySelectorAll("[class*='_action'] > button, [tabindex] > button")]
        .find((one) => !one.closest("[aria-hidden=true]"))!;
      const click = new MouseEvent("click", { bubbles: true, cancelable: true, detail });
      Object.defineProperty(click, "timeStamp", { value: last + later });
      on.dispatchEvent(click);
      stopped.push(click.defaultPrevented);
      await new Promise((drawn) => setTimeout(drawn));
      last = performance.now();
    }
    return stopped;
  }, row);

test("with a finger too, on a phone where every tap says it is the first one", async ({ page }) => {
  await page.goto(at("wait", 1));
  // Until then the page shows the first step, as the server sends it.
  await expect(shows(page, 1)).toBeVisible();
  expect(await clicks(page, [[1, 0], [1, 100]])).toEqual([false, true]);
  await expect(shows(page, 2)).toBeVisible();
  // Apart, each one is a press. The question comes up under the second, and then
  // what goes on, under the fourth.
  const twice = [[1, 400], [1, 100], [1, 400], [1, 100]] as [number, number][];
  expect(await clicks(page, twice)).toEqual([false, true, false, true]);
  await expect(shows(page, 3)).toBeVisible();
  await expect(question(page)).toHaveCount(0);
  // A mouse set to count slower clicks as double: a second later, it is another press.
  expect(await clicks(page, [[1, 400], [2, 500], [2, 1000]])).toEqual([false, true, false]);
  await expect(shows(page, 5)).toBeVisible();
  // At the end, what goes on is another run.
  expect(await clicks(page, [[1, 400], [1, 400], [1, 400], [1, 100]])).toEqual([false, false, false, true]);
  await expect(page).toHaveURL(at("wait", 8));

  // A key counts as no click, even one pressed before the last step was drawn.
  await page.goto(at("wait", 1));
  await expect(shows(page, 1)).toBeVisible();
  expect(await clicks(page, [[1, 0], [0, -200]])).toEqual([false, false]);
  await expect(shows(page, 3)).toBeVisible();

  // Nor does it choose another run, when the choices come up under it.
  await page.goto(at("reminder", 5));
  const chosen = await button(page, s.another).evaluate((another: HTMLElement) => {
    another.click();
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
    return document.querySelector("label:has(small)")!.dispatchEvent(click);
  });
  expect(chosen).toBe(false);
  await expect(page).toHaveURL(at("reminder", 5));
});

test("before the first step, the code shows where the chosen crash will be", async ({ page }) => {
  await page.goto(practice);
  // What the choices say, then and later.
  const hint = moments(page).locator("p").filter({ visible: true });
  await expect(hint).toHaveText([s.compare]);
  const lines = page.locator("pre code > span");
  const soon = page.getByRole("img", { name: "Acá muere", exact: true });
  for (const [index, crash] of crashes.entries()) {
    await moments(page).getByRole("radio").nth(index).check();
    await expect(lines.filter({ has: soon }).locator("> :nth-child(3)")).toHaveText([
      code[{ wait: 2, quote: 1, reminder: 3 }[crash]],
    ]);
    // And the steps show when, with the same mark.
    await expect(rail(page).locator("> *", { has: page.locator("[data-mark=died]") })).toHaveText([
      String(crashedAt[crash]),
    ]);
  }
  await button(page, ready.press).click();
  await expect(soon).toHaveCount(0);
  await expect(hint).toHaveText([s.chooseHint]);
});

test("over the story, a line says which crash this is, and leads back to the three", async ({
  page,
}) => {
  await page.goto(at("reminder", 5));
  await expect(run(page)).toHaveText("Caída 3 de 3: durante remindCustomer Elegir otra");
  await run(page).evaluate((line) => line.scrollIntoView({ behavior: "instant" }));
  await expect(moments(page)).not.toBeInViewport();
  const left = await page.evaluate(() => scrollY);
  expect(await leaving(button(page, s.another))).toBeGreaterThan(left - 50);
  await expect(moments(page)).toBeInViewport({ ratio: 1 });
  await expect(moments(page).getByRole("radio", { checked: true })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(run(page)).toHaveText("Caída 2 de 3: durante createQuote Elegir otra");
  // At the first step, they are right above.
  await expect(shows(page, 0)).toBeVisible();
  await expect(button(page, s.another)).toHaveCount(0);
});

test("in a low window, the rows the step says nothing about go together", async ({ page }) => {
  const ids = events(page).filter({ visible: true }).locator("td:first-child");
  const together = page.getByRole("button", { name: /^Ya estaba/ });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(at("wait", 4));
  await expect(together).toHaveText("Ya estaban: 1, 5, 7 y 11");
  await expect(together).toHaveAttribute("aria-expanded", "false");
  // As easy to press on a phone.
  await page.setViewportSize({ width: 375, height: 812 });
  expect((await together.boundingBox())!.height).toBeGreaterThanOrEqual(24);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(ids).toHaveText(["12"]);
  await button(page, start.press).click();
  await expect(together).toHaveText("Ya estaban: 1, 5, 11 y 12");
  await expect(ids).toHaveText(["7"]);

  // Asked for, they stay until another run. They were there: they do not arrive.
  await together.click();
  await expect(together).toHaveAttribute("aria-expanded", "true");
  await expect(stage(page)).not.toHaveAttribute("data-moving");
  await expect(ids).toHaveText(["1", "5", "7", "11", "12"]);
  await button(page, toWait).click();
  await expect(ids).toHaveText(["1", "5", "7", "11", "12"]);
  await together.click();
  await expect(ids).toHaveText(["12"]);
  await together.click();
  await moments(page).getByRole("radio", { name: "Durante remindCustomer" }).check();
  await button(page, ready.press).click();
  // Two rows, and both are new.
  await expect(ids).toHaveText(["1", "5", ""]);
  await expect(together).toHaveCount(0);
  await button(page, "Dejar que createQuote termine").click();
  await expect(ids).toHaveText(["7", "11"]);

  // When the step says nothing of any, the last two are there.
  await page.goto(at("reminder", crashedAt.reminder));
  await expect(together).toHaveText("Ya estaban: 1, 5, 7 y 11");
  await expect(ids).toHaveText(["12", "16", ""]);
  await page.goto(at("wait", 3));
  await expect(together).toHaveText("Ya estaban: 1 y 5");
  await expect(ids).toHaveText(["7", "11"]);

  // With room for all, or with all of them asked for, none is put away.
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(ids).toHaveText(["1", "5", "7", "11"]);
  await expect(together).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 720 });
  await button(page, s.showAll).click();
  await expect(ids).toHaveCount(11);
  await expect(together).toHaveCount(0);
});

test("going back only rewinds: it never changes the crash", async ({ page }) => {
  await page.goto(at("quote", 3));
  await back(page).click();
  await expect(question(page)).toBeVisible();
  await button(page, "createQuote").click();
  const timeout = button(page, "Dejar pasar los 10 segundos");
  await expect(timeout).toHaveAccessibleDescription(/^Predijiste: “createQuote”\./);

  // Before the crash, Worker A is alive again and can only be killed.
  await back(page).click();
  await expect(page).toHaveURL(/\?crash=quote&step=1$/);
  await expect(shows(page, 1)).toBeVisible();
  await expect(simulator(page).getByText(A, { exact: true })).toBeVisible();
  await expect(buttons(page)).toHaveText([kill.press, s.previous]);
  await expect(back(page)).toBeVisible();
  // An answer is not reminded where the question was not asked yet.
  await expect(button(page, kill.press)).toHaveAccessibleDescription(kill.hint);

  // The prediction is still there.
  await button(page, kill.press).click();
  await expect(question(page)).toHaveCount(0);
  await expect(timeout).toHaveAccessibleDescription(/^Predijiste: “createQuote”\./);

  await back(page).click();
  await back(page).click();
  await expect(shows(page, 0)).toBeVisible();
  await expect(back(page)).toHaveCount(0);
  await expect(button(page, ready.press)).toBeFocused();
});

test("choosing another moment starts another repair", async ({ page }) => {
  await page.goto(at("wait", 3));
  await button(page, "Nada").click();
  await moments(page).getByRole("radio", { name: "Durante createQuote" }).check();
  await expect(page).toHaveURL(/\?crash=quote&step=0$/);
  await button(page, ready.press).click();
  await button(page, kill.press).click();
  await expect(question(page)).toBeVisible();
});

// The first words of what each answer is told. Only one of the three was so.
const verdicts: Record<Crash, RegExp[]> = {
  wait: [/^Predijiste “nada”, y así fue: /, /^Predijiste createQuote\. /, /^Predijiste createQuote y la espera\. /],
  quote: [/^Predijiste “nada”\. /, /^Predijiste createQuote, y así fue: /, /^Predijiste un error\. /],
  reminder: [/^Predijiste las dos\. /, /^Predijiste “nada”\. /, /^Predijiste remindCustomer, y así fue: /],
};

for (const crash of crashes)
  test(`each prediction is told what came of it, after a crash in "${crash}"`, async ({ page }) => {
    const asked = crashedAt[crash];
    const why = (step: number) => s.stories[crash][step].why!;
    const last = narration(page).locator("p").last();
    for (const [index, answer] of answers[crash].entries()) {
      await page.goto(at(crash, asked));
      await expect(question(page)).toHaveAccessibleName(
        "Cuando arranque el Worker B, ¿qué se va a ejecutar otra vez?",
      );
      await button(page, answer).click();
      // Not a word of it until it happens.
      await expect(last).toHaveText(why(asked));
      await button(page, scenarios[crash][asked].press).click();
      await expect(last).toHaveText(why(asked + 1));
      await button(page, start.press).click();
      await expect(last).toHaveText(verdicts[crash][index]);
      await button(page, scenarios[crash][asked + 2].press).click();
      await expect(last).toHaveText(why(asked + 3));
      await forget(page);
    }

    // Nobody is told anything without an answer.
    await page.goto(at(crash, asked + 2));
    await expect(last).toHaveText(why(asked + 2));
  });

test("with forced colours, the marks of the lines are in the colour of the text", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active", colorScheme: "dark" });
  await page.goto(at("reminder", 8));
  await expect(shows(page, 8)).toBeVisible();
  const colors = await page.locator("svg[data-mark]").evaluateAll((marks) => {
    const text = document.body.appendChild(document.createElement("p"));
    text.style.cssText = "forced-color-adjust: none; color: CanvasText";
    return [text, ...marks].map((element) => getComputedStyle(element).color);
  });
  expect(colors.length).toBeGreaterThan(3);
  expect(new Set(colors).size).toBe(1);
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
  await expect(button(page, toWait)).toBeFocused();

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
        page.locator("[data-all]").evaluate((table) => table.getBoundingClientRect().top + scrollY);
      // The first answer, or the only button that goes on.
      const forward = buttons(page).first();
      const presses = Object.values(scenarios).flat().length + crashes.length - 1;

      // Only where things end up matters here.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      let start = await top();
      for (let press = 0; press < presses; press++) {
        await forward.click();
        // On a phone, the name of another crash can take one more line.
        if (width < 840 && page.url().endsWith("step=0")) start = await top();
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
  await button(page, "Nada").click();
  for (const press of ["Dejar pasar los 3 días", start.press]) await button(page, press).click();

  // From top to bottom, with nothing over what matters.
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
  const parts = ["[aria-live=polite]", "pre", "tr[data-reading=true]"];
  const tops = [];
  for (const part of parts) {
    const { y, height } = await box(part);
    tops.push(y, y + height);
  }
  const { y } = (await button(page, toWait).boundingBox())!;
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
    await button(page, "createQuote").click();
    // Answering is not a step: nothing moves.
    await expect(stage(page)).not.toHaveAttribute("data-moving");
    await button(page, "Dejar pasar los 10 segundos").click();
    await expect(page.locator("tr[data-new]")).toHaveText([/intento\s2/]);
    await expect(page.locator("tr[data-new]")).toHaveAttribute("data-new", "next");
    // The same one arrives again when it changes: its row has no number.
    await page.evaluate(() => document.getAnimations().forEach((one) => one.finish()));
    await button(page, start.press).click();
    expect((await motion(page)).filter(({ of }) => of === "")).toHaveLength(1);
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
    await expect(memory(page)).toContainText("quote-17");
  });
});

test("starting brings the story, the code and the history into view", async ({ page }) => {
  // A low window has no room for the line of the choice. There the button is
  // below the edge, and the focus that it gets does not take the page to it.
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto(practice);
  await expect(button(page, ready.press)).not.toBeInViewport();
  expect(await leaving(button(page, ready.press))).toBeLessThan(50);
  await arrive(page);
  await expect(narration(page)).toBeInViewport({ ratio: 1 });
  expect(await topOf(page)).toBeLessThan(0);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(practice);
  expect(await topOf(page)).toBeGreaterThan(100);
  expect(await leaving(button(page, ready.press))).toBeLessThan(50);
  await arrive(page);
  await expect(run(page)).toBeInViewport({ ratio: 1 });
  await expect(events(page).last()).toBeInViewport({ ratio: 1 });

  // After that, the page stays where the reader left it. A scroll would then
  // be instant, and seen at once.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => scrollBy({ top: -60, behavior: "instant" }));
  const left = await topOf(page);
  await button(page, "Dejar que createQuote termine").click();
  expect(await topOf(page)).toBe(left);
});

test("hides internal Events until asked", async ({ page }) => {
  await page.goto(at("wait", 8));
  // The step comes from the address once the page runs: the rows are read after that.
  await expect(shows(page, 8)).toBeVisible();
  const ids = () => events(page).locator("td:first-child").allTextContents();
  expect(await ids()).toEqual(["1", "5", "7", "11", "12", "16", "18", "22"]);
  await expect(page.getByText("Se muestran 8 de 22 Events. Mostrar todos")).toBeVisible();

  await button(page, s.showAll).click();
  expect(await ids()).toHaveLength(22);
  await expect(page.getByText("Se muestran 22 de 22 Events.")).toBeVisible();

  await button(page, s.showMain).click();
  expect(await ids()).toHaveLength(8);

  // After a crash, the attempt that a Worker took says which one it is, though its
  // Event keeps no error. A first one says nothing.
  await page.goto(at("quote", 9));
  await button(page, s.showAll).click();
  await expect(events(page).filter({ hasText: "ActivityTaskStarted" })).toHaveText([
    "6Un Worker tomó el presupuestoActivityTaskStartedIntento 2.Iniciado",
    "17Un Worker tomó el avisoActivityTaskStartedIniciadoNuevo",
  ]);
});

test("the second quote leads to the lesson that says how to avoid it", async ({ page }) => {
  const { number } = lessons.find(({ slug }) => slug === "idempotency")!;
  await page.goto(at("quote", 5));
  await expect(narration(page)).toContainText(`la idempotencia (lección ${number})`);
  await page.goto(at("quote", 5).replace("/es/", "/en/"));
  await expect(narration(page)).toContainText(`idempotency exists (lesson ${number})`);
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
    await expect(narration(page)).toHaveText(`Paso 0 de 8. ${said(s.stories.wait[0])}`);
    await expect(shows(page, 0)).toBeVisible();
    await expect(page.getByText(s.emptyHistory)).toBeVisible();
    await expect(button(page, s.showAll)).toHaveCount(0);
  }
  await button(page, ready.press).click();
  await expect(page.getByText(s.emptyHistory)).toHaveCount(0);

  await page.goto(at("reminder", 11));
  await expect(shows(page, 11)).toBeVisible();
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
  await expect(buttons(page)).toHaveText(["Dejar que remindCustomer termine", s.previous]);
});

test("speaks English too", async ({ page }) => {
  await page.goto("/en/learn/durable-execution/practice/?crash=reminder&step=6");
  await expect(narration(page)).toHaveText(
    `Step 6 of 11. ${said(en.simulator.stories.reminder[6])}`,
  );
  await expect(page.getByText("Worker B, retrying")).toBeVisible();
  await expect(events(page).last()).toHaveText("No Event yet: remindCustomer, attempt 2In progress");
  await expect(shows(page, 6)).toBeVisible();
  for (const crash of crashes)
    expect(en.simulator.stories[crash]).toHaveLength(scenarios[crash].length);
});

test("sets names of code in the code font", async ({ page }) => {
  await page.goto(at("quote", 4));
  await expect(narration(page).locator("code")).toHaveText(["createQuote"]);
  // Long names wrap between words, never inside one.
  await expect(events(page).locator("div code").first()).toHaveJSProperty(
    "innerHTML",
    "Workflow<wbr>Execution<wbr>Started",
  );
});

// A number stays with what it counts, or names: a no-break space, as wide as a space.
test("keeps a wait with its number, in what it says, on its button and in its Events", async ({
  page,
}) => {
  const nbsp = "\u00a0";
  await page.goto(at("wait", 3));
  // And a Worker with its letter.
  expect(await question(page).locator("legend").textContent()).toBe(
    `Cuando arranque el Worker${nbsp}B, ¿qué se va a ejecutar otra vez?`,
  );
  await button(page, "Nada").click();
  expect(await buttons(page).first().textContent()).toBe(`Dejar pasar los 3${nbsp}días`);
  await page.goto(at("wait", 4));
  // The step comes from the address once the page runs: it is read after that.
  await expect(shows(page, 4)).toBeVisible();
  expect(await narration(page).locator("li").allTextContents()).toEqual([
    `Reloj: terminó la espera de 3${nbsp}días.`,
    "Código: nadie lo ejecuta.",
    `Historial: nuevo Event${nbsp}12, “Pasaron los 3${nbsp}días”.`,
  ]);
  const said = (type: string) =>
    events(page).filter({ hasText: type }).locator("div > span").first().textContent();
  expect(await said("TimerStarted")).toBe(`Empezó la espera de 3${nbsp}días`);
  expect(await said("TimerFired")).toBe(`Pasaron los 3${nbsp}días`);
  await page.goto(at("quote", 2));
  await button(page, "createQuote").click();
  expect(await buttons(page).first().textContent()).toBe(`Dejar pasar los 10${nbsp}segundos`);
  expect(await page.locator("p[id$=-hint]").textContent()).toBe(
    `Predijiste: “createQuote”.createQuote tiene 10${nbsp}segundos para responder. Ese plazo es su timeout.`,
  );
  // Each thing has its line.
  const [predicted, next] = await page
    .locator("p[id$=-hint] > span")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect()));
  expect(next.top).toBeGreaterThanOrEqual(predicted.bottom);
});

test("shows the value each Event keeps, as it was recorded", async ({ page }) => {
  await page.goto(at("wait", 8));
  const kept = histories.wait.filter((event) => "result" in event);
  expect(kept.map(({ id, result }) => [id, result])).toEqual([[7, "quote-17"]]);
  await expect(page.locator("tr", { hasText: "Resultado:" })).toHaveText([
    /^7El presupuesto quedó listo.*Resultado: 'quote-17'Completado$/,
  ]);
});

test("says what each mark next to the code means, and what its columns are", async ({ page }) => {
  await page.goto(practice);
  const [columns, legend] = [0, 1].map((place) =>
    page.locator("[data-empty] > p[aria-hidden]").nth(place).locator("> span"),
  );
  await expect(columns).toHaveText(["A", "B"]);
  await expect(legend).toHaveText([
    "en curso",
    "ejecutado",
    "leído del historial",
    "murió",
    "A y B: Workers",
  ]);
  // Each one with its own shape.
  const drawings = await legend.locator("svg").evaluateAll((all) => all.map((svg) => svg.innerHTML));
  expect(new Set(drawings).size).toBe(4);
  // On a phone too, all of them.
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(legend.filter({ visible: true })).toHaveCount(5);
});

test("gives each state its own icon", async ({ page }) => {
  await page.goto(at("wait", 7));
  // The step comes from the address once the page runs: the rows are read after that.
  await expect(shows(page, 7)).toBeVisible();
  const icons = await events(page).locator("svg").evaluateAll((elements) =>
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

test("the three runs can be read as text, each with its result", async ({ page }) => {
  await page.goto(practice);
  await page.getByText(s.transcript, { exact: true }).click();
  const transcript = page.locator("details", { hasText: s.transcript });
  await expect(transcript.locator("> p")).toHaveText([
    "Caída 1 de 3: durante la espera",
    "Resultado: nada se repitió",
    "Caída 2 de 3: durante createQuote",
    "Resultado: createQuote: 2 intentos",
    "Caída 3 de 3: durante remindCustomer",
    "Resultado: remindCustomer: 2 intentos",
  ]);
  const runs = transcript.locator("ol");
  await expect(runs).toHaveCount(crashes.length);
  for (const [index, crash] of crashes.entries())
    await expect(runs.nth(index).locator("> li")).toHaveText(
      s.stories[crash].map((told) => said(told)),
    );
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
  // The first line and the last one do nothing: there is no room for them.
  expect(lines.map(({ rows }) => rows.join(""))).toEqual(code.slice(1, -1));
  expect(lines[0].rows).toEqual(["  const quote = ", "await createQuote(", "id);"]);
  for (const line of lines.filter(({ rows }) => rows.length > 1)) expect(line.further).toBe(true);
  expect(lines.every(({ marks, inside, behind }) => marks && inside && behind)).toBe(true);
  // And the coloured line.
  await expect(page.locator("[data-active]")).toHaveCount(1);
});
