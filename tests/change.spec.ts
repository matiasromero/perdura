import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import longerWait from "../src/simulator/histories/longer-wait.json";
import newStep from "../src/simulator/histories/new-step.json";
import reorder from "../src/simulator/histories/reorder.json";
import { said } from "./story";
import { expect, test } from "./test";

const histories = { reorder, "longer-wait": longerWait, "new-step": newStep };
type Change = keyof typeof histories;
const changes = Object.keys(histories) as Change[];
const practice = "/es/learn/replay-and-determinism/practice/";
const at = (change: Change, step: number) => `${practice}?change=${change}&step=${step}`;
const s = { ...es.simulator, ...es.change };

const quote = "  const quote = await createQuote(id);";
const wait = "  await sleep('3 days');";
const remind = "  await remindCustomer(id, quote);";
// The steps of each version, in order.
const current = [quote, wait, remind];
const code = {
  reorder: [quote, remind, wait],
  "longer-wait": [quote, "  await sleep('5 days');", remind],
  "new-step": [quote, wait, remind, "  await notifyShop(id);"],
};
const changed = { reorder: [2, 3], "longer-wait": [2], "new-step": [4] };

type Step = {
  status: string;
  // The version the Worker has: the one before the change, or the new one.
  old?: boolean;
  line?: number;
  // What each line says, and the Event it left or was compared with.
  marks: string[];
  saved: number;
  compared?: [id: number, state: string];
  reading?: number;
  pending?: [string, string];
  memory?: string;
  flight?: "recall";
  press: string;
  hint: string;
};

const known = "quote = 'quote-17' del Event 7";
const ready: Step = {
  status: "Worker A, esperando",
  old: true,
  line: 2,
  marks: ["A ejecutado 5", "A en curso 11"],
  saved: 11,
  memory: known,
  press: "Publicar el cambio",
  hint: "El Worker A se detiene y arranca el Worker B, con el código nuevo.",
};
const deployed: Step = {
  status: "Worker B, código nuevo",
  marks: [],
  saved: 11,
  press: "Dejar pasar los 3 días",
  hint: "Tu predicción: no. El servicio le dará la reparación al Worker B.",
};
const follow = { press: "Dejar que el código siga" };
const compare = "Pedirá el paso siguiente, y se comparará con el historial.";
const fresh = "El paso siguiente no está en el historial: es trabajo nuevo.";
const reread = (worker: string, saved: number): [Step, Step] => [
  {
    status: `Worker ${worker}, en replay`,
    line: 1,
    marks: [`${worker} coincide 5`],
    saved,
    compared: [5, "Coincide"],
    reading: 7,
    memory: known,
    flight: "recall",
    ...follow,
    hint: compare,
  },
  {
    status: `Worker ${worker}, en replay`,
    line: 2,
    marks: [`${worker} coincide 5`, `${worker} coincide 11`],
    saved,
    compared: [11, "Coincide"],
    reading: 12,
    memory: known,
    ...follow,
    hint: fresh,
  },
];
const running = (worker: string, activity: string, saved: number, marks: string[]): Step => ({
  status: `Worker ${worker}, ejecutando`,
  line: marks.length,
  marks: marks.map((mark) => `${worker} ${mark}`),
  saved,
  pending: [`${activity}, intento 1`, "En curso"],
  memory: known,
  press: `Dejar que ${activity} termine`,
  hint: "El Worker informará el resultado.",
});
const done = (worker: string, saved: number, marks: string[], press: string): Step => ({
  status: "Terminado",
  marks: marks.map((mark) => `${worker} ${mark}`),
  saved,
  memory: known,
  press,
  hint: "Es la misma reparación abierta, con otro cambio.",
});
const matched = ["coincide 5", "coincide 11"];

const scenarios: Record<Change, Step[]> = {
  reorder: [
    ready,
    deployed,
    reread("B", 14)[0],
    {
      status: "Worker B, en replay",
      line: 2,
      marks: ["B coincide 5", "B no coincide 11"],
      saved: 14,
      compared: [11, "No coincide"],
      memory: known,
      press: "Dejar que el Worker B lo informe",
      hint: "Un paso que no coincide no se puede saltar.",
    },
    {
      status: "Worker B, con error",
      marks: ["B coincide 5", "B no coincide 11"],
      saved: 15,
      pending: ["Workflow Task, intento 2", "Volverá a fallar"],
      memory: "quote = 'quote-17' se perdió",
      press: "Volver al código anterior",
      hint: "Arranca el Worker C, con el código que esta reparación conoce.",
    },
    ...reread("C", 17).map((step) => ({ ...step, old: true })),
    { ...running("C", "remindCustomer", 19, [...matched, "en curso 19"]), old: true },
    {
      ...done("C", 25, [...matched, "ejecutado 19"], "Probar una espera más larga"),
      old: true,
    },
  ],
  "longer-wait": [
    ready,
    deployed,
    ...reread("B", 14),
    running("B", "remindCustomer", 16, [...matched, "en curso 16"]),
    done("B", 22, [...matched, "ejecutado 16"], "Probar un paso nuevo al final"),
  ],
  "new-step": [
    ready,
    deployed,
    ...reread("B", 14),
    running("B", "remindCustomer", 16, [...matched, "en curso 16"]),
    running("B", "notifyShop", 22, [...matched, "ejecutado 16", "en curso 22"]),
    done("B", 28, [...matched, "ejecutado 16", "ejecutado 22"], "Probar el cambio de orden"),
  ],
};

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const simulator = (page: Page) => page.getByRole("group", { name: s.label });
const buttons = (page: Page) => simulator(page).getByRole("button");
const narration = (page: Page) => page.locator("[aria-live=polite]");
const moments = (page: Page) => page.getByRole("group", { name: "¿Qué cambio publicas?" });
const lines = (page: Page) => page.locator("pre code > span");

// "B coincide 5": the Worker, what the line did and the Event next to it.
const marksOf = (page: Page) =>
  lines(page).evaluateAll((all) =>
    all.flatMap((line) => {
      const mark = line.querySelector(":scope > svg[role=img]");
      const event = line.children[1].textContent;
      return mark ? [`${mark.getAttribute("aria-label")!.slice(7).replace(":", "")} ${event}`] : [];
    }),
  );

// The main Events, as plain rows.
const rows = (page: Page) =>
  page.locator("tbody tr").evaluateAll((all) =>
    all.map((row) => {
      const [id, event, state] = row.querySelectorAll("td");
      const text = id.textContent ? event.querySelector("span") : event;
      return [id.textContent, text!.textContent, state.textContent];
    }),
  );

const states = { Started: "Iniciado", Scheduled: "Programado", Completed: "Completado", Fired: "Cumplido", Failed: "Falló" };

function expectedRows(change: Change, { saved, compared, reading, pending }: Step) {
  const events: { id: number; type: string; activity?: string }[] = histories[change];
  const main = events
    .slice(0, saved)
    .filter(({ type }) => type === "WorkflowTaskFailed" || !/WorkflowTask|TaskStarted/.test(type))
    .map(({ id, type, activity }) => {
      const text = s.events[(activity ? `${type} ${activity}` : type) as keyof typeof s.events];
      const state = Object.entries(states).find(([suffix]) => type.endsWith(suffix))![1];
      const now = id === compared?.[0] ? compared[1] : id === reading ? "Se lee ahora" : state;
      return [String(id), text, now];
    });
  return pending ? [...main, ["", ...pending]] : main;
}

for (const change of changes)
  test(`tells the recorded story when the change is "${change}"`, async ({ page }) => {
    const steps = scenarios[change];
    expect(s.stories[change]).toHaveLength(steps.length);
    expect(en.change.stories[change]).toHaveLength(steps.length);

    await page.goto(at(change, 0));
    for (const [index, step] of steps.entries()) {
      if (index === 1) {
        await expect(buttons(page)).toHaveText(["Sí", "No", s.back]);
        await button(page, "No").click();
      }
      await expect(narration(page)).toContainText(said(s.stories[change][index]));
      await expect(page.getByText(`Paso ${index} de ${steps.length - 1}`)).toBeVisible();
      await expect(simulator(page).getByText(step.status, { exact: true })).toBeVisible();

      // The code of this Worker, and the lines that changed in it.
      const version = step.old ? current : code[change];
      await expect(lines(page).locator("> span:last-child")).toHaveText([
        "export async function repairWorkflow(id: string) {",
        ...version,
        "}",
        // As tall as the longest one.
        ...(version.length < 4 ? [""] : []),
      ]);
      const bars = await lines(page).evaluateAll((all) =>
        all.flatMap((line, at) => (line.querySelector('[aria-label="línea cambiada"]') ? [at] : [])),
      );
      expect(bars).toEqual(step.old ? [] : changed[change]);

      await expect(page.locator("[data-active]")).toHaveText(
        step.line ? [new RegExp(version[step.line - 1].replace(/[()]/g, "\\$&"))] : [],
      );
      if (step.line)
        await expect(page.locator("[data-active]")).toHaveAttribute(
          "data-active",
          step.compared ? "read" : "new",
        );
      expect(await marksOf(page)).toEqual(step.marks);
      expect(await rows(page)).toEqual(expectedRows(change, step));
      await expect(page.locator("tr[data-same] td:first-child")).toHaveText(
        step.compared ? [String(step.compared[0])] : [],
      );
      await expect(page.getByText("Memoria:")).toHaveText(
        `Memoria: ${step.memory ?? "nada todavía"}`,
      );
      await expect(page.locator("[data-kind] > code")).toHaveText(
        step.flight ? ["'quote-17'"] : [],
      );
      if (step.flight)
        await expect(page.locator("[data-kind]")).toHaveAttribute("data-flight", step.flight);
      // A saved value would leave from the call that returned it.
      await expect(page.locator("[data-stop=source]")).toHaveText([quote]);

      await expect(buttons(page)).toHaveText(index ? [step.press, s.back] : [step.press]);
      await expect(button(page, step.press)).toHaveAccessibleDescription(step.hint);
      if (index < steps.length - 1) await button(page, step.press).click();
    }
  });

test("shows the code that was deployed to record each history", async () => {
  for (const change of changes) {
    const file = readFileSync(`examples/replay-and-determinism/changes/${change}.ts`, "utf8");
    expect(file).toContain(`{\n${code[change].join("\n")}\n}\n`);
  }
});

test("each change leaves its result, and after the last one comes the explanation", async ({
  page,
}) => {
  await page.goto(practice);
  const results = moments(page).locator("small");
  await expect(moments(page).getByRole("radio", { checked: true })).toHaveAccessibleName(
    /^Avisar antes de esperar/,
  );
  const untried = "Sin probar";
  const all = ["Quedó atascada", "Siguió, y esperó 3 días", "Siguió, con el paso nuevo"];
  for (const [index, change] of changes.entries()) {
    await expect(page).toHaveURL(index ? new RegExp(`change=${change}&step=0$`) : practice);
    for (const [step, { press }] of scenarios[change].slice(0, -1).entries()) {
      await expect(results.nth(index)).toHaveText(untried);
      if (step === 1) await button(page, "Sí").click();
      await button(page, press).click();
    }
    await expect(results).toHaveText(all.map((text, at) => (at <= index ? text : untried)));
    if (index < 2) await button(page, scenarios[change].at(-1)!.press).click();
  }
  const explanation = simulator(page).getByRole("link", { name: "Leer la explicación" });
  await expect(explanation).toBeFocused();
  await expect(explanation).toHaveAccessibleDescription(
    "Compara los tres resultados: solo un cambio dejó atascada la reparación.",
  );
  await explanation.click();
  await expect(page).toHaveURL(/\/es\/learn\/replay-and-determinism\/explanation\/$/);
});

test("the prediction is judged where the code meets the history", async ({ page }) => {
  const verdict = narration(page).locator("strong");
  for (const change of changes)
    for (const answer of ["Sí", "No"]) {
      await page.goto(at(change, 1));
      await expect(
        page.getByRole("group", { name: "Cuando el Worker B retome esta reparación, ¿podrá seguir?" }),
      ).toBeVisible();
      await button(page, answer).click();
      await button(page, deployed.press).click();
      await expect(verdict).toHaveCount(0);
      await button(page, follow.press).click();
      const right = change === "reorder" ? "No" : "Sí";
      await expect(verdict).toHaveText(answer === right ? "Acertaste." : "No fue así.");
      await button(page, scenarios[change][3].press).click();
      await expect(verdict).toHaveCount(0);
    }

  // Reading the history again with the previous code does not judge twice.
  await page.goto(at("reorder", 1));
  await button(page, "No").click();
  for (const { press } of scenarios.reorder.slice(1, 6)) await button(page, press).click();
  await expect(page.getByText("Paso 6 de 8")).toBeVisible();
  await expect(verdict).toHaveCount(0);
});

test("a step that does not match looks different from one that does", async ({ page }) => {
  const compared = page.locator("tr[data-same]");
  const icon = compared.locator("svg");
  await page.goto(at("reorder", 2));
  await expect(compared).toHaveAttribute("data-same", "true");
  await expect(icon).toHaveAttribute("data-state", "Scheduled");
  await button(page, follow.press).click();
  await expect(compared).toHaveAttribute("data-same", "false");
  await expect(compared).toHaveCSS("outline-style", "dashed");
  await expect(icon).toHaveAttribute("data-state", "Failed");
  await expect(icon.locator("path")).toHaveCount(1);
  // The cross is new, and the line that matched before stays still.
  await expect(page.locator("pre [data-new]")).toHaveCount(1);
  await expect(page.locator("pre [data-new]")).toHaveAttribute("data-mark", "died");

  // Another Worker starts over: its first mark is new too.
  await button(page, scenarios.reorder[3].press).click();
  await expect(page.locator("pre [data-new]")).toHaveCount(0);
  await button(page, scenarios.reorder[4].press).click();
  await expect(page.locator("pre [data-new]")).toHaveCount(1);
});

test("a Workflow Task that failed is not a retry: it says only what failed", async ({ page }) => {
  const failed = reorder.find(({ type }) => type === "WorkflowTaskFailed")!;
  for (const [language, texts] of [
    ["es", es],
    ["en", en],
  ] as const)
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(at("reorder", 4).replace("/es/", `/${language}/`));
      const row = page
        .locator("tbody tr")
        .filter({ has: page.locator("td:first-child", { hasText: new RegExp(`^${failed.id}$`) }) });
      const event = row.locator("td").nth(1);
      // Its sentence and its type, and nothing about an attempt.
      await expect(event.locator(":scope > div > *")).toHaveText([
        texts.simulator.events.WorkflowTaskFailed,
        "WorkflowTaskFailed",
      ]);
      await expect(event).toHaveText(`${texts.simulator.events.WorkflowTaskFailed}WorkflowTaskFailed`);
      await expect(event).not.toContainText("undefined");
    }
});

test("says what each mark means, and which column has the Events", async ({ page }) => {
  await page.goto(practice);
  const legend = page.locator("p[aria-hidden]").last();
  await expect(legend.locator("> span")).toHaveText([
    "en curso",
    "ejecutado",
    "coincide",
    "no coincide",
    "línea cambiada",
  ]);
  await expect(legend.locator("> span > span")).toHaveCSS("border-left-style", "solid");
  await expect(page.locator("p[aria-hidden]").first().locator("span")).toHaveText(["", "Event"]);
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
      const forward = page.getByRole("group", { name: /^Simula/ }).getByRole("button").first();
      const presses = Object.values(scenarios).flat().length + changes.length - 1;

      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const start = await top();
      for (let press = 0; press < presses; press++) {
        await forward.click();
        expect(Math.abs((await top()) - start), page.url()).toBeLessThanOrEqual(1);
      }
      await expect(page).toHaveURL(/change=new-step&step=6$/);
    });

// A number stays with what it counts: a no-break space, as wide as a space.
test("keeps a wait with its number, in its choices, its story and its button", async ({ page }) => {
  const nbsp = "\u00a0";
  await page.goto(at("longer-wait", 0));
  expect(await moments(page).locator("label").nth(1).textContent()).toBe(
    `Esperar 5${nbsp}días, no 3Sin probar`,
  );
  await page.goto(at("longer-wait", 1));
  // The step comes from the address once the page runs: it is read after that.
  await expect(page.getByText("Paso 1 de")).toBeVisible();
  expect(await narration(page).textContent()).toBe(
    `El Worker B tiene el código nuevo: espera 5${nbsp}días en lugar de 3. Por ahora no hay ningún error.`,
  );
  await button(page, "No").click();
  expect(await buttons(page).first().textContent()).toBe(`Dejar pasar los 3${nbsp}días`);
});

test("a broken URL starts at step 0", async ({ page }) => {
  for (const search of ["?change=wait&step=2", "?change=reorder&step=9", "?crash=reorder&step=2"]) {
    await page.goto(practice + search);
    await expect(page.getByText("Paso 0 de 8")).toBeVisible();
  }
});
