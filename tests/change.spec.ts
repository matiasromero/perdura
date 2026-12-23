import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import longerWait from "../src/simulator/histories/longer-wait.json";
import newStep from "../src/simulator/histories/new-step.json";
import reorder from "../src/simulator/histories/reorder.json";
import { buttons, events, memory, results, said, shows } from "./story";
import { expect, forget, test } from "./test";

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
  hint?: string;
};

const known = "quote = 'quote-17' del Event 7";
const ready: Step = {
  status: "Worker A, esperando",
  old: true,
  line: 2,
  marks: ["A ejecutado 5", "A en curso 11"],
  saved: 11,
  memory: known,
  press: "Desplegar el cambio",
  hint: "El Worker A se detiene y arranca el Worker B, con el código nuevo.",
};
const deployed: Step = {
  status: "Worker B, código nuevo",
  marks: [],
  saved: 11,
  press: "Dejar pasar los 3 días",
  hint: "El servicio le da la reparación al Worker B.",
};
// The name of each press is where the code gets to.
const toWait = "Dejar que el código llegue a la espera";
const toReminder = "Dejar que el código llegue a remindCustomer";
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
    press: toWait,
  },
  {
    status: `Worker ${worker}, en replay`,
    line: 2,
    marks: [`${worker} coincide 5`, `${worker} coincide 11`],
    saved,
    compared: [11, "Coincide"],
    reading: 12,
    memory: known,
    press: toReminder,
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
});
const done = (worker: string, saved: number, marks: string[], press: string): Step => ({
  status: "Terminado",
  marks: marks.map((mark) => `${worker} ${mark}`),
  saved,
  memory: known,
  press,
});
const matched = ["coincide 5", "coincide 11"];

const scenarios: Record<Change, Step[]> = {
  reorder: [
    ready,
    deployed,
    { ...reread("B", 14)[0], press: toReminder },
    {
      status: "Worker B, en replay",
      line: 2,
      marks: ["B coincide 5", "B no coincide 11"],
      saved: 14,
      compared: [11, "No coincide"],
      memory: known,
      press: "Dejar que el Worker B informe que no coincide",
    },
    {
      status: "Worker B, con un error",
      marks: ["B coincide 5", "B no coincide 11"],
      saved: 15,
      pending: ["Workflow Task, intento 2", "Va a fallar igual"],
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

// Every question can be answered the same. What each answer is told, and at
// which step: where the code meets the changed line or, when it does not
// match, once the repair is seen to stay open.
const answers = ["Sigue con el resto", "Queda trabada", "Falla y se cierra"];
const settled: Record<Change, number> = { reorder: 4, "longer-wait": 3, "new-step": 3 };
const verdicts: Record<Change, RegExp[]> = {
  reorder: [
    /^Predijiste que sigue\. No puede: /,
    /^Predijiste que queda trabada, y así fue: /,
    /^Predijiste que falla y se cierra\. Queda abierta: /,
  ],
  "longer-wait": [
    /^Predijiste que sigue, y así fue: el historial también tiene una espera/,
    /^Predijiste que queda trabada\. No: el historial también tiene una espera/,
    /^Predijiste que falla y se cierra\. No hay error: el historial también tiene una espera/,
  ],
  "new-step": [
    /^Predijiste que sigue, y así fue: lo guardado coincide/,
    /^Predijiste que queda trabada\. No: lo guardado coincide/,
    /^Predijiste que falla y se cierra\. No hay error: lo guardado coincide/,
  ],
};

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const simulator = (page: Page) => page.getByRole("group", { name: s.label });
const narration = (page: Page) => page.locator("[aria-live=polite]");
const moments = (page: Page) => page.getByRole("group", { name: "¿Qué cambio desplegás?" });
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

// The word at the end of each line whose mark changed.
const wordsOf = (page: Page) =>
  lines(page)
    .locator("> [data-word]:not([data-soon])")
    .evaluateAll((words) => words.map((word) => word.dataset.word));

// The main Events, as plain rows. The last word is what the step did to each.
const rows = (page: Page) =>
  events(page).evaluateAll((all) =>
    all.map((row) => {
      const [id, event, state] = row.querySelectorAll("td");
      return [
        id.textContent,
        id.textContent
          ? event.querySelector("span")!.textContent
          : event.textContent.replaceAll("\u00a0", " "),
        state.querySelector("span")!.textContent,
        state.querySelector("strong")?.textContent ?? "",
      ];
    }),
  );

const states = { Started: "Iniciado", Scheduled: "Programado", Completed: "Completado", Fired: "Cumplido", Failed: "Falló" };

function expectedRows(change: Change, index: number) {
  const { saved, compared, reading, pending } = scenarios[change][index];
  const before = scenarios[change][index - 1];
  const all: { id: number; type: string; activity?: string }[] = histories[change];
  const main = all
    .slice(0, saved)
    .filter(({ type }) => type === "WorkflowTaskFailed" || !/WorkflowTask|TaskStarted/.test(type))
    .map(({ id, type, activity }) => {
      const text = s.events[(activity ? `${type} ${activity}` : type) as keyof typeof s.events];
      const state = Object.entries(states).find(([suffix]) => type.endsWith(suffix))![1];
      const now = id === compared?.[0] ? compared[1] : id === reading ? "Se lee ahora" : state;
      return [String(id), text, now, before && id > before.saved ? "Nuevo" : ""];
    });
  if (!pending) return main;
  const [attempt, state] = pending;
  return [...main, ["", `Sin Event todavía: ${attempt}`, state, ""]];
}

for (const change of changes)
  test(`tells the recorded story when the change is "${change}"`, async ({ page }) => {
    const steps = scenarios[change];
    expect(s.stories[change]).toHaveLength(steps.length);
    expect(en.change.stories[change]).toHaveLength(steps.length);

    const [answer] = answers;
    const { verdict } = s.predictions[change].answers[0];
    await page.goto(at(change, 0));
    for (const [index, step] of steps.entries()) {
      if (index === 1) {
        await expect(buttons(page)).toHaveText([...answers, s.previous]);
        await button(page, answer).click();
      }
      // The step, whole, is what a screen reader says.
      const end = index === steps.length - 1 ? "Resultados: 1 de 3." : "";
      const told = said(s.stories[change][index], index === settled[change] ? verdict : undefined);
      await expect(narration(page)).toHaveText(
        `Paso ${index} de ${steps.length - 1}. ${told}${end}`,
      );
      await expect(shows(page, index)).toBeVisible();
      const status = simulator(page).getByText(step.status, { exact: true });
      await expect(status).toBeVisible();
      // In a box, when the step changed it.
      const changedStatus = index > 0 && step.status !== steps[index - 1].status;
      await expect(status.and(page.locator("[data-fresh]"))).toHaveCount(changedStatus ? 1 : 0);

      // The code of this Worker, and the lines that changed in it.
      const version = step.old ? current : code[change];
      await expect(lines(page).locator("> :nth-child(3)")).toHaveText([
        "export async function repairWorkflow(id: string) {",
        ...version,
        "}",
        // As tall as the longest one.
        ...(version.length < 4 ? [""] : []),
      ]);
      const bars = await lines(page).evaluateAll((all) =>
        all.flatMap((line, at) => (line.querySelector('[aria-label^="línea cambiada"]') ? [at] : [])),
      );
      expect(bars).toEqual(step.old ? [] : changed[change]);

      await expect(page.locator("[data-active]")).toHaveText(
        step.line ? [new RegExp(version[step.line - 1].replace(/[()]/g, "\\$&"))] : [],
      );
      if (step.line)
        await expect(page.locator("[data-active]")).toHaveAttribute(
          "data-active",
          step.compared ? "read" : step.pending ? "new" : "wait",
        );
      expect(await marksOf(page)).toEqual(step.marks);
      // "B coincide 5": a mark is new when it says something else than before.
      const fresh = step.marks.filter((mark, at) => index && mark !== steps[index - 1].marks[at]);
      expect(await wordsOf(page)).toEqual(fresh.map((mark) => mark.slice(2).replace(/ \d+$/, "")));
      expect(await rows(page)).toEqual(expectedRows(change, index));
      await expect(page.locator("tr[data-same] td:first-child")).toHaveText(
        step.compared ? [String(step.compared[0])] : [],
      );
      await expect(memory(page)).toHaveText(`Memoria: ${step.memory ?? "nada todavía"}`);
      await expect(page.locator("[data-kind] > code")).toHaveText(
        step.flight ? ["'quote-17'"] : [],
      );
      if (step.flight)
        await expect(page.locator("[data-kind]")).toHaveAttribute("data-flight", step.flight);
      // A saved value would leave from the call that returned it.
      await expect(page.locator("[data-stop=source]")).toHaveText([quote]);

      // What was predicted stays in sight until it is known.
      await expect(buttons(page)).toHaveText(index ? [step.press, s.previous] : [step.press]);
      const predicted = index > 0 && index < settled[change] ? `Predijiste: “${answer}”.` : "";
      await expect(button(page, step.press)).toHaveAccessibleDescription(
        [predicted, step.hint].filter(Boolean).join(" "),
      );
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
  await expect(moments(page).getByRole("radio", { checked: true })).toHaveAccessibleName(
    /^Avisar antes de esperar/,
  );
  const untried = "Sin probar";
  const all = ["Quedó trabada", "Siguió, y esperó 3 días", "Siguió, con el paso nuevo"];
  for (const [index, change] of changes.entries()) {
    await expect(page).toHaveURL(index ? new RegExp(`change=${change}&step=0$`) : practice);
    for (const [step, { press }] of scenarios[change].slice(0, -1).entries()) {
      await expect(results(page).nth(index)).toHaveText(untried);
      if (step === 1) await button(page, answers[0]).click();
      await button(page, press).click();
    }
    await expect(results(page)).toHaveText(all.map((text, at) => (at <= index ? text : untried)));
    if (index < 2) await button(page, scenarios[change].at(-1)!.press).click();
  }
  const explanation = simulator(page).getByRole("link", { name: "Leer la explicación" });
  await expect(explanation).toBeFocused();
  await expect(explanation).toHaveAccessibleDescription(
    "Hasta donde llega el historial, el código tiene que pedir los mismos pasos, en el mismo orden; lo que viene después se puede cambiar.",
  );
  await explanation.click();
  await expect(page).toHaveURL(/\/es\/learn\/replay-and-determinism\/explanation\/$/);
});

for (const change of changes)
  test(`each prediction is told what came of it, when the change is "${change}"`, async ({
    page,
  }) => {
    const last = narration(page).locator("p").last();
    for (const [index, answer] of answers.entries()) {
      await page.goto(at(change, 1));
      await expect(
        page.getByRole("group", { name: "Cuando el Worker B retome esta reparación, ¿qué va a pasar?" }),
      ).toBeVisible();
      await button(page, answer).click();
      // Not a word of it until it happens, nor after.
      for (let step = 1; step <= settled[change] + 1; step++) {
        const why = s.stories[change][step].why!;
        await expect(last).toHaveText(step === settled[change] ? verdicts[change][index] : why);
        await button(page, scenarios[change][step].press).click();
      }
      await forget(page);
    }
  });

test("a step that does not match looks different from one that does", async ({ page }) => {
  const compared = page.locator("tr[data-same]");
  const icon = compared.locator("svg");
  await page.goto(at("reorder", 2));
  await expect(compared).toHaveAttribute("data-same", "true");
  await expect(icon).toHaveAttribute("data-state", "Scheduled");
  await button(page, toReminder).click();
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

test("a Workflow Task that failed is not a retry: it says what failed, and keeps its error folded", async ({
  page,
}) => {
  const failed = reorder.find(({ type }) => type === "WorkflowTaskFailed")!;
  expect(failed.failure).toMatch(/^\[TMPRL1100\] /);
  for (const [language, texts] of [
    ["es", es],
    ["en", en],
  ] as const)
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(at("reorder", 4).replace("/es/", `/${language}/`));
      const row = events(page).filter({
        has: page.locator("td:first-child", { hasText: new RegExp(`^${failed.id}$`) }),
      });
      // Its sentence and its type, and nothing about an attempt.
      const title = texts.simulator.error;
      await expect(row.locator("td").nth(1).locator(":scope > div > *")).toHaveText([
        texts.simulator.events.WorkflowTaskFailed,
        "WorkflowTaskFailed",
        `${title}${failed.failure}`,
      ]);
      // The message to look for in a log, for whoever asks: all of it in sight.
      const error = row.locator("details code");
      await expect(error).toBeHidden();
      await row.getByText(title, { exact: true }).click();
      await expect(error).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
});

test("says what each mark means, and which column has the Events", async ({ page }) => {
  await page.goto(practice);
  const [columns, legend] = [0, 1].map((place) =>
    page.locator("[data-empty] > p[aria-hidden]").nth(place),
  );
  await expect(legend.locator("> span")).toHaveText([
    "en curso",
    "ejecutado",
    "coincide",
    "no coincide",
    "línea cambiada",
  ]);
  await expect(legend.locator("> span > span")).toHaveCSS("border-left-style", "solid");
  await expect(columns.locator("span")).toHaveText(["", "Event"]);
  // The name of the column is whole, over its numbers.
  expect(
    await columns.locator("span").last().evaluate((name) => name.getClientRects().length),
  ).toBe(1);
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
      const forward = buttons(page).first();
      const presses = Object.values(scenarios).flat().length + changes.length - 1;

      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      let start = await top();
      for (let press = 0; press < presses; press++) {
        await forward.click();
        // On a phone, the name of another change can take one more line.
        if (width < 840 && page.url().endsWith("step=0")) start = await top();
        expect(Math.abs((await top()) - start), page.url()).toBeLessThanOrEqual(1);
      }
      await expect(page).toHaveURL(/change=new-step&step=6$/);
    });

// A number stays with what it counts, or names: a no-break space, as wide as a space.
test("keeps a wait with its number, in its choices, its story and its button", async ({ page }) => {
  const nbsp = "\u00a0";
  await page.goto(at("longer-wait", 0));
  const choice = moments(page).locator("label > span").nth(1);
  expect(await choice.evaluate((name) => name.firstChild!.textContent)).toBe(
    `Esperar 5${nbsp}días, no 3`,
  );
  // A line keeps its number, and what the code says is set as code.
  for (const [path, words] of [
    [at("longer-wait", 0), `Vas a cambiar la línea${nbsp}2, la espera: '3 days' pasa a ser '5 days'.`],
    [at("longer-wait", 0).replace("es", "en"), `You will change line${nbsp}2, the wait: '3 days' becomes '5 days'.`],
  ]) {
    await page.goto(path);
    const why = narration(page).locator("p").last();
    await expect(why.locator("code")).toHaveText(["'3 days'", "'5 days'"]);
    expect(await why.textContent()).toBe(words);
  }
  await page.goto(at("longer-wait", 1));
  await button(page, answers[0]).click();
  expect(await buttons(page).first().textContent()).toBe(`Dejar pasar los 3${nbsp}días`);
  await button(page, deployed.press).click();
  expect(await narration(page).locator("p").first().textContent()).toBe(
    `Pasaron 3${nbsp}días y B retomó la reparación.`,
  );
  expect(await narration(page).locator("li").first().textContent()).toBe(
    `Reloj: terminó la espera. Nuevo Event${nbsp}12.`,
  );
});

test("a broken URL starts at step 0", async ({ page }) => {
  for (const search of ["?change=wait&step=2", "?change=reorder&step=9", "?crash=reorder&step=2"]) {
    await page.goto(practice + search);
    await expect(shows(page, 0)).toBeVisible();
    await expect(narration(page)).toHaveText(`Paso 0 de 8. ${said(s.stories.reorder[0])}`);
  }
});

test("before it is deployed, the code shows what the change will touch", async ({ page }) => {
  await page.goto(practice);
  const marked = (name: string) =>
    lines(page)
      .filter({ has: page.getByRole("img", { name, exact: true }) })
      .locator("> :nth-child(3)");
  for (const [index, change] of changes.entries()) {
    await moments(page).getByRole("radio").nth(index).check();
    await expect(marked(s.preview[change])).toHaveText(
      // A new step goes after the last one, before the end.
      change === "new-step" ? ["}"] : changed[change].map((line) => current[line - 1]),
    );
  }
  await button(page, ready.press).click();
  for (const change of changes) await expect(marked(s.preview[change])).toHaveCount(0);
});

test("the longer wait says beside it what it was", async ({ page }) => {
  await page.goto(at("longer-wait", 1));
  const line = lines(page).nth(2);
  await expect(line.getByRole("img", { name: "línea cambiada, antes: '3 days'" })).toBeVisible();
  // It is drawn after the code, which is copied without it.
  const was = line.locator("> :nth-child(3) > [data-word]");
  await expect(was).toHaveAttribute("data-word", "antes: '3 days'");
  await expect(was).toBeVisible();
  await expect(line.locator("> :nth-child(3)")).toHaveText(code["longer-wait"][1]);
  // The other two changes take the place of nothing.
  for (const change of ["reorder", "new-step"] as const) {
    await page.goto(at(change, 1));
    await expect(line.or(lines(page).nth(4)).getByRole("img", { name: "línea cambiada", exact: true }).first()).toBeVisible();
    await expect(lines(page).locator("> :nth-child(3) > [data-word]")).toHaveCount(0);
  }
});
