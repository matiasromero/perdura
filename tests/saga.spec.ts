import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import cardDeclined from "../src/content/histories/saga/card-declined.json";
import lostAnswerAfter from "../src/content/histories/saga/lost-answer-after.json";
import lostAnswerBefore from "../src/content/histories/saga/lost-answer-before.json";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import supplier from "../src/simulator/histories/supplier.json";
import * as told from "./story";
import { buttons, events, memory, results, shows, story } from "./story";
import { expect, forget, phoneCode, test } from "./test";

type Event = { id: number; type: string; name?: string; attempt?: number; failure?: string };
type Failure = "card-declined" | "lost-answer-before" | "lost-answer-after";
const histories: Record<Failure, Event[]> = {
  "card-declined": cardDeclined,
  "lost-answer-before": lostAnswerBefore,
  "lost-answer-after": lostAnswerAfter,
};
const failures = Object.keys(histories) as Failure[];
const practice = "/es/learn/saga/practice/";
const at = (failure: Failure, step: number) => `${practice}?undo=${failure}&step=${step}`;
const s = { ...es.simulator, ...es.saga };

// A text of this simulator has its code between backticks: the page shows it
// without them.
const plain = (text: string) => text.replaceAll("`", "");
const said = (...step: Parameters<typeof told.said>) => plain(told.said(...step));

// What the page shows of each version: the `try` of the loop goes on one line.
const joined = "      try { await compensate(); } …";
const before = [
  "export async function repairWorkflow(id: string) {",
  "  const undo: (() => Promise<void>)[] = [];",
  "  try {",
  "    undo.push(() => releasePart(id));",
  "    await reservePart(id);",
  "    undo.push(() => cancelTechnician(id));",
  "    await bookTechnician(id);",
  "    undo.push(() => refundCard(id));",
  "    await chargeCard(id);",
  "  } catch (err) {",
  "    undo.reverse();",
  "    for (const compensate of undo) {",
  joined,
  "    }",
  "    throw err;",
  "  }",
  "}",
];
const after = [
  "export async function registerAfterWorkflow(id: string) {",
  ...before.slice(1, 3),
  ...[4, 3, 6, 5, 8, 7].map((line) => before[line]),
  ...before.slice(9),
];
const moved = [4, 6, 8];
const code = (failure: Failure) => (failure === "lost-answer-after" ? after : before);

type System = "Proveedor" | "Técnico" | "Sistema de pagos";
// What a step changes. All the rest stays as the step before left it, but for
// the line that runs and what the service waits for.
type Step = {
  status?: string;
  line?: number;
  // What the Worker did on a line, from 0, and the Event it left.
  marks?: Record<number, string>;
  saved?: number;
  pending?: [string, string];
  // The list of the code, and whether it turns around here.
  undo?: Record<string, "anotada" | "en curso" | "hecha">;
  turns?: true;
  outside?: Partial<Record<System, string>>;
  press: string;
  hint?: string;
};
const steps: Record<Failure, Step[]> = {
  "card-declined": [
    {
      status: "Worker A, esperando",
      press: "Iniciar la reparación",
      hint: "Reserva el repuesto, agenda la visita y cobra, en ese orden.",
    },
    {
      status: "Worker A, ejecutando",
      line: 4,
      marks: { 3: "ejecutado", 4: "Event 5: en curso" },
      saved: 5,
      pending: ["reservePart, intento 1", "En curso"],
      undo: { releasePart: "anotada" },
      press: "Dejar que reservePart termine",
    },
    {
      line: 6,
      marks: { 4: "Event 5: ejecutado", 5: "ejecutado", 6: "Event 11: en curso" },
      saved: 11,
      pending: ["bookTechnician, intento 1", "En curso"],
      undo: { cancelTechnician: "anotada" },
      outside: { Proveedor: "Repuesto reservado" },
      press: "Dejar que bookTechnician termine",
    },
    {
      line: 8,
      marks: { 6: "Event 11: ejecutado", 7: "ejecutado", 8: "Event 17: en curso" },
      saved: 17,
      pending: ["chargeCard, intento 1", "En curso"],
      undo: { refundCard: "anotada" },
      outside: { Técnico: "Visita agendada" },
      press: "Rechazar la tarjeta",
      hint: "El sistema de pagos no cobra nada.",
    },
    {
      status: "Worker A, con un error",
      marks: { 8: "Event 17: falló" },
      saved: 19,
      outside: { "Sistema de pagos": "Tarjeta rechazada" },
      press: "Dejar que el código siga",
      hint: "El error lleva el código al catch.",
    },
    {
      status: "Worker A, deshaciendo",
      line: 12,
      marks: { 10: "ejecutado", 12: "Event 23: en curso" },
      saved: 23,
      pending: ["refundCard, intento 1", "En curso"],
      undo: { refundCard: "en curso" },
      turns: true,
      press: "Dejar que refundCard termine",
    },
    {
      line: 12,
      marks: { 12: "Event 29: en curso" },
      saved: 29,
      pending: ["cancelTechnician, intento 1", "En curso"],
      undo: { refundCard: "hecha", cancelTechnician: "en curso" },
      press: "Dejar que cancelTechnician termine",
    },
    {
      line: 12,
      marks: { 12: "Event 35: en curso" },
      saved: 35,
      pending: ["releasePart, intento 1", "En curso"],
      undo: { cancelTechnician: "hecha", releasePart: "en curso" },
      outside: { Técnico: "Visita cancelada" },
      press: "Dejar que releasePart termine",
    },
    {
      status: "Worker A, esperando",
      marks: { 12: "Event 35: ejecutado" },
      saved: 37,
      undo: { releasePart: "hecha" },
      outside: { Proveedor: "Repuesto liberado" },
      press: "Dejar que el código termine",
    },
    {
      status: "Terminado, con un error",
      marks: { 14: "Event 41: ejecutado" },
      saved: 41,
      press: "Probar perdiendo la respuesta",
    },
  ],
  "lost-answer-before": [
    {
      status: "Worker A, esperando",
      press: "Iniciar la reparación",
      hint: "Reserva el repuesto, agenda la visita y cobra, en ese orden.",
    },
    {
      status: "Worker A, ejecutando",
      line: 4,
      marks: { 3: "ejecutado", 4: "Event 5: en curso" },
      saved: 5,
      pending: ["reservePart, intento 1", "En curso"],
      undo: { releasePart: "anotada" },
      press: "Cortar la conexión",
      hint: "Se corta después de que el proveedor reserva.",
    },
    {
      status: "Worker A, con un error",
      line: 4,
      pending: ["reservePart, intento 2", "En 1 segundo"],
      outside: { Proveedor: "Repuesto reservado" },
      press: "Dejar pasar los reintentos",
      hint: "reservePart tiene 10 segundos en total, con sus reintentos. Ese plazo es su scheduleToCloseTimeout.",
    },
    {
      marks: { 4: "Event 5: falló" },
      saved: 7,
      press: "Dejar que el código siga",
      hint: "El error lleva el código al catch.",
    },
    {
      status: "Worker A, deshaciendo",
      line: 12,
      marks: { 10: "ejecutado", 12: "Event 11: en curso" },
      saved: 11,
      pending: ["releasePart, intento 1", "En curso"],
      undo: { releasePart: "en curso" },
      press: "Dejar que releasePart termine",
    },
    {
      status: "Worker A, esperando",
      marks: { 12: "Event 11: ejecutado" },
      saved: 13,
      undo: { releasePart: "hecha" },
      outside: { Proveedor: "Repuesto liberado" },
      press: "Dejar que el código termine",
    },
    {
      status: "Terminado, con un error",
      marks: { 14: "Event 17: ejecutado" },
      saved: 17,
      press: "Probar anotando después",
    },
  ],
  "lost-answer-after": [
    {
      status: "Worker A, esperando",
      press: "Iniciar la reparación",
      hint: "Reserva el repuesto, agenda la visita y cobra, en ese orden.",
    },
    {
      status: "Worker A, ejecutando",
      line: 3,
      marks: { 3: "Event 5: en curso" },
      saved: 5,
      pending: ["reservePart, intento 1", "En curso"],
      undo: {},
      press: "Cortar la conexión",
      hint: "Se corta después de que el proveedor reserva.",
    },
    {
      status: "Worker A, con un error",
      line: 3,
      pending: ["reservePart, intento 2", "En 1 segundo"],
      outside: { Proveedor: "Repuesto reservado" },
      press: "Dejar pasar los reintentos",
      hint: "reservePart tiene 10 segundos en total, con sus reintentos. Ese plazo es su scheduleToCloseTimeout.",
    },
    {
      marks: { 3: "Event 5: falló" },
      saved: 7,
      press: "Dejar que el código siga",
      hint: "El error lleva el código al catch.",
    },
    {
      status: "Worker A, ejecutando",
      line: 11,
      marks: { 10: "ejecutado", 11: "ejecutado" },
      press: "Dejar que el código termine",
    },
    {
      status: "Terminado, con un error",
      marks: { 14: "Event 11: ejecutado" },
      saved: 11,
      press: "Probar con la tarjeta rechazada",
    },
  ],
};
// The steps where the reader predicts and where they learn whether it was so.
const asked: Record<Failure, [number, number]> = {
  "card-declined": [4, 5],
  "lost-answer-before": [2, 5],
  "lost-answer-after": [2, 4],
};
const answers = (failure: Failure) =>
  failure === "card-declined"
    ? ["refundCard", "cancelTechnician", "releasePart"]
    : ["Sin reservar", "Reservado", "Reservado y después liberado"];

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const simulator = (page: Page) => page.getByRole("group", { name: s.label });
const world = (page: Page) => page.getByRole("group", { name: "Afuera de Temporal" });
const lines = (page: Page) => page.locator("pre code > span");
const question = (page: Page, failure: Failure) =>
  page.getByRole("group", {
    name:
      failure === "card-declined"
        ? "El sistema de pagos rechazó la tarjeta. ¿Qué Activity se ejecuta justo después?"
        : "La conexión se va a cortar en todos los intentos. ¿Cómo queda el repuesto al final?",
  });

// What the first two columns say of each line, the word at its end and whether
// it is marked as moved: only of the lines that have something.
const marksOf = (page: Page) =>
  lines(page).evaluateAll((all) =>
    all.map((line) => {
      const [mark, event] = line.children;
      return {
        mark: mark.getAttribute("aria-label"),
        event: event.textContent,
        word: line.querySelector<HTMLElement>("[data-word]:not([data-soon])")?.dataset.word,
        moved: line.querySelector('[aria-label="línea movida"]') !== null,
      };
    }),
  );

// The main Events, as plain rows: what happened, what the Event keeps, its
// state, and what the step did to it.
const rows = (page: Page) =>
  events(page).evaluateAll((all) =>
    all.map((row) => {
      const [id, event, state] = row.querySelectorAll("td");
      const [text, kept] = event.querySelectorAll(":scope > div > span");
      return [
        ...(id.textContent
          ? [
              id.textContent,
              text.textContent,
              kept?.textContent.trim() ?? event.querySelector("details > code")?.textContent ?? "",
            ]
          : [event.textContent]),
        state.querySelector("span")!.textContent,
        state.querySelector("strong")?.textContent ?? "",
      ].map((text) => text.replaceAll("\u00a0", " "));
    }),
  );
const states = {
  Started: "Iniciado",
  Scheduled: "Programado",
  Completed: "Completado",
  Failed: "Falló",
};
// Straight from the recording, but for the name of each Event.
const recorded = (failure: Failure, from: number, to: number) =>
  histories[failure]
    .slice(0, to)
    .filter(({ type, attempt = 1 }) => attempt > 1 || !/WorkflowTask|TaskStarted/.test(type))
    .map(({ id, type, name, attempt = 1, failure: error = "" }) => [
      String(id),
      s.events[(name ? `${type} ${name}` : type) as keyof typeof s.events],
      attempt > 1 ? `Intento ${attempt}.` : error,
      Object.entries(states).find(([suffix]) => type.endsWith(suffix))![1],
      id > from ? "Nuevo" : "",
    ]);

for (const failure of failures)
  test(`tells the recorded story of "${failure}": the code, its list, the other systems and the history`, async ({
    page,
  }) => {
    const all = steps[failure];
    expect(s.stories[failure]).toHaveLength(all.length);
    expect(en.saga.stories[failure]).toHaveLength(all.length);
    // What the supplier printed, a line for each attempt that reached it: the
    // answer never came back, but the first one had reserved the part.
    const reached = histories[failure]
      .filter(({ type, name = "" }) => type === "ActivityTaskStarted" && name.endsWith("Part"))
      .flatMap(({ name, attempt }) => Array<string>(attempt!).fill(name!));
    expect(supplier[failure]).toEqual(
      reached.map((name, index) =>
        name === "releasePart" ? "released" : index ? "already reserved" : "reserved",
      ),
    );
    const [answer] = answers(failure);
    const { verdict } = s.predictions[failure].answers[0];
    const [asks, resolves] = asked[failure];

    let status = "";
    let saved = 0;
    const marks: Record<number, string> = {};
    let list: string[] | undefined;
    const noted: Record<string, string> = {};
    let turned = false;
    const outside: Record<System, string> = {
      Proveedor: "Nada reservado",
      Técnico: "Nada agendado",
      "Sistema de pagos": "Nada cobrado",
    };

    await page.goto(at(failure, 0));
    for (const [index, step] of all.entries()) {
      if (index === asks) {
        // The question takes the place of the button.
        await expect(question(page, failure)).toBeVisible();
        await expect(buttons(page)).toHaveText([...answers(failure), s.previous]);
        await button(page, answer).click();
      }
      // The step, whole, is what a screen reader says.
      const text = said(s.stories[failure][index], index === resolves ? verdict : undefined);
      const end = index === all.length - 1 ? "Resultados: 1 de 3." : "";
      await expect(story(page)).toHaveText(`Paso ${index} de ${all.length - 1}. ${text}${end}`);
      await expect(shows(page, index)).toBeVisible();

      status = step.status ?? status;
      const shown = simulator(page).getByText(status, { exact: true });
      await expect(shown).toBeVisible();
      const changed = index > 0 && step.status !== undefined;
      await expect(shown.and(page.locator("[data-fresh]"))).toHaveCount(changed ? 1 : 0);

      // Each line that ran, the Event it left and, if it is news, a word.
      Object.assign(marks, step.marks);
      expect(await marksOf(page)).toEqual(
        code(failure).map((_, line) => ({
          mark: marks[line] ?? null,
          event: marks[line]?.match(/\d+/)?.[0] ?? "",
          word: step.marks?.[line]?.replace(/^.*: /, ""),
          moved: failure === "lost-answer-after" && moved.includes(line),
        })),
      );
      await expect(page.locator("[data-active] > :nth-child(3)")).toHaveText(
        step.line ? [code(failure)[step.line]] : [],
      );
      // Nobody runs it while the service waits to try again.
      if (step.line)
        await expect(page.locator("[data-active]")).toHaveAttribute(
          "data-active",
          step.pending?.[1] === "En 1 segundo" ? "wait" : "new",
        );

      // The list, as the code has it.
      const was = { ...noted };
      if (step.undo) list ??= [];
      for (const [name, state] of Object.entries(step.undo ?? {})) {
        if (!was[name]) list!.push(name);
        noted[name] = state;
      }
      if (step.turns) {
        list!.reverse();
        turned = true;
      }
      const entries = (list ?? []).map((name) => `${name} ${noted[name]}`);
      const inside = entries.length ? (turned ? "dada vuelta" : "") + entries.join("") : "vacía";
      const value = list ? `undo ${inside}` : "nada todavía";
      await expect(memory(page)).toHaveText(`Memoria: ${value}`);
      const items = memory(page).getByRole("listitem");
      await expect(items).toHaveText(entries);
      // With the same marks as the code. What only waits has none.
      const icons = { anotada: undefined, "en curso": "now", hecha: "ran" };
      expect(
        await items.evaluateAll((all) => all.map((one) => one.querySelector("svg")?.dataset.mark)),
      ).toEqual((list ?? []).map((name) => icons[noted[name] as keyof typeof icons]));
      // In a box, a name that was not there, or what became of one that was.
      const boxed = (list ?? [])
        .filter((name) => step.undo?.[name])
        .map((name) => (was[name] ? noted[name] : name));
      if (step.turns) boxed.unshift("dada vuelta");
      if (step.undo && !list!.length) boxed.push("vacía");
      await expect(memory(page).locator("[data-fresh]")).toHaveText(boxed);

      // What each system has, and which of it somebody has to let go of.
      Object.assign(outside, step.outside);
      const news = (system: string) => (system in (step.outside ?? {}) ? "Cambió" : "");
      await expect(world(page).getByRole("listitem")).toHaveText(
        Object.entries(outside).map(([system, state]) => system + state + news(system)),
      );
      // A phone has no room for the word, only for the box.
      await expect(world(page).locator("[data-fresh]")).toHaveText(
        Object.values(step.outside ?? {}),
      );
      const held = ["Repuesto reservado", "Visita agendada"];
      await expect(world(page).locator("[data-held=true]")).toHaveText(
        Object.values(outside).filter((state) => held.includes(state)),
      );

      const from = saved;
      saved = step.saved ?? saved;
      expect(await rows(page)).toEqual([
        ...recorded(failure, from, saved),
        ...(step.pending ? [[...step.pending, ""]] : []),
      ]);

      // What was predicted stays in sight until it is known.
      await expect(buttons(page)).toHaveText(index ? [step.press, s.previous] : [step.press]);
      const predicted = index >= asks && index < resolves ? `Predijiste: “${answer}”.` : "";
      await expect(button(page, step.press)).toHaveAccessibleDescription(
        [predicted, step.hint].filter(Boolean).join(" "),
      );
      if (index < all.length - 1) await button(page, step.press).click();
    }
    // Among the steps, the one with the failure is marked.
    await expect(page.getByRole("radio", { name: /, falla$/ })).toHaveAccessibleName(
      `Paso ${asks}, falla`,
    );
    // The part is left as the last line that the supplier printed says.
    expect(outside.Proveedor).toBe(
      supplier[failure].at(-1) === "released" ? "Repuesto liberado" : "Repuesto reservado",
    );
  });

test("shows the code that ran to record each history, with one line for what the loop does with an error", async ({
  page,
}) => {
  const file = readFileSync("examples/saga/workflows.ts", "utf8");
  const whole = [
    "      try {",
    "        await compensate();",
    "      } catch (failure) {",
    "        log.error('Compensation failed', { failure });",
    "      }",
  ];
  for (const failure of failures) {
    await page.goto(at(failure, 0));
    await expect(shows(page, 0)).toBeVisible();
    await expect(lines(page).locator("> :nth-child(3)")).toHaveText(code(failure));
    await expect(page.locator("pre")).toHaveAccessibleName("workflows.ts");
    const ran = code(failure).flatMap((line) => (line === joined ? whole : line));
    expect(file).toContain(`\n${ran.join("\n")}\n`);
  }
  await expect(simulator(page).getByText("workflows.ts", { exact: true })).toBeVisible();
  // Beside them, what happened on each one and the Event it left.
  const heads = page.locator("[data-empty] > p[aria-hidden]").first().locator("span");
  await expect(heads).toHaveText(["", "Event"]);
  // The two versions differ only in the lines that are marked, and in the name.
  expect(after.filter((line, index) => line !== before[index])).toHaveLength(7);
  expect(after.slice(1).toSorted()).toEqual(before.slice(1).toSorted());
});

test("each failure leaves its result, and after the last one comes the explanation", async ({
  page,
}) => {
  await page.goto(practice);
  const untried = "Sin probar";
  const left = [
    "undo con 3, repuesto liberado",
    "undo con 1, repuesto liberado",
    "undo vacía, repuesto reservado",
  ];
  for (const [index, failure] of failures.entries()) {
    await expect(page).toHaveURL(index ? new RegExp(`undo=${failure}&step=0$`) : practice);
    for (const [step, { press }] of steps[failure].slice(0, -1).entries()) {
      await expect(results(page).nth(index)).toHaveText(untried);
      if (step === asked[failure][0]) await button(page, answers(failure)[0]).click();
      await button(page, press).click();
    }
    const now = left.map((text, at) => (at <= index ? text : untried));
    await expect(results(page)).toHaveText(now);
    // The table says the same, and leads to what is left to try.
    await expect(page.getByRole("table", { name: "Resultados" }).getByRole("cell")).toHaveText(
      now.map((text) => (text === untried ? "Probar" : text)),
    );
    if (index < 2) await button(page, steps[failure].at(-1)!.press).click();
  }
  const explanation = simulator(page).getByRole("link", { name: "Leer la explicación" });
  await expect(explanation).toBeFocused();
  await expect(explanation).toHaveAccessibleDescription(
    "Un paso que falló puede haber ocurrido igual. Anotá cómo deshacerlo antes de ejecutarlo.",
  );
  await explanation.click();
  await expect(page).toHaveURL(/\/es\/learn\/saga\/explanation\/$/);
});

// What each answer is told where it is settled.
const verdicts: Record<Failure, RegExp[]> = {
  "card-declined": [
    /^Predijiste refundCard, y así fue: está en la lista aunque el cobro falló, /,
    /^Predijiste cancelTechnician\. Primero va refundCard, .+ antes del cobro\.$/,
    /^Predijiste releasePart\. Fue la primera que entró, .+ va al final\.$/,
  ],
  "lost-answer-before": [
    /^Predijiste “sin reservar”\. reservePart falló, .+ releasePart tuvo que liberarlo\.$/,
    /^Predijiste “reservado”\. Lo estuvo hasta recién: /,
    /^Predijiste “reservado y después liberado”, y así fue: /,
  ],
  "lost-answer-after": [
    /^Predijiste “sin reservar”\. reservePart falló, .+ nadie lo va a liberar\.$/,
    /^Predijiste “reservado”, y así fue: /,
    /^Predijiste “reservado y después liberado”\. Eso pasa si .+ antes .+ Acá se anota después\.$/,
  ],
};
for (const failure of failures)
  test(`each prediction is told what came of it, in "${failure}"`, async ({ page }) => {
    const last = story(page).locator("p").last();
    const [asks, resolves] = asked[failure];
    const why = (step: number) => plain(s.stories[failure][step].why!);
    for (const [index, answer] of answers(failure).entries()) {
      await page.goto(at(failure, asks));
      await question(page, failure).getByRole("button", { name: answer, exact: true }).click();
      // Not a word of it until then, nor after.
      for (let step = asks; step < steps[failure].length - 1; step++) {
        await expect(last).toHaveText(step === resolves ? verdicts[failure][index] : why(step));
        await button(page, steps[failure][step].press).click();
      }
      await expect(story(page)).not.toContainText("Predijiste");
      await forget(page);
    }
  });

test("before the first step, the code shows where the chosen failure will be, and which lines moved", async ({
  page,
}) => {
  await page.goto(practice);
  const moments = page.getByRole("group", { name: "¿Qué sale mal?" }).getByRole("radio");
  for (const [index, failure] of failures.entries()) {
    await moments.nth(index).check();
    const soon = page.getByRole("img", { name: s.preview[failure], exact: true });
    await expect(lines(page).filter({ has: soon }).locator("> :nth-child(3)")).toHaveText([
      failure === "card-declined" ? "    await chargeCard(id);" : "    await reservePart(id);",
    ]);
    const bars = page.getByRole("img", { name: "línea movida", exact: true });
    await expect(bars).toHaveCount(failure === "lost-answer-after" ? 3 : 0);
    // The marks it has, what "…" leaves out and, if there are any, those lines.
    const legend = page.locator("[data-empty] > p[aria-hidden]").nth(1);
    await expect(legend.locator("> span:visible")).toHaveText([
      "ejecutado",
      "falló",
      "…: si falla, lo escribe en el log y sigue",
      ...(failure === "lost-answer-after" ? ["línea movida"] : []),
    ]);
  }
  await button(page, "Iniciar la reparación").click();
  await expect(page.locator("[data-soon]")).toHaveCount(0);
});

test("the last attempt and the recorded error stay in sight, and what was there before folds", async ({
  page,
}) => {
  // As tall as a history that shows all of its rows in another simulator.
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto(at("lost-answer-before", 3));
  await expect(shows(page, 3)).toBeVisible();
  // The recording does not say how attempt 3 ended.
  const sixth = page.getByRole("row").filter({ hasText: "Intento 4." });
  await expect(sixth).toBeVisible();
  await expect(sixth).not.toContainText("El anterior falló");
  const error = page.locator("td code", { hasText: /^other side closed$/ });
  await expect(error).toBeHidden();
  await page.getByText("Ver el error grabado").click();
  await expect(error).toBeVisible();

  const first = page.getByRole("cell", { name: "1", exact: true });
  await expect(first).toBeHidden();
  await button(page, "Ya estaban: 1 y 5").click();
  await expect(first).toBeVisible();
  await expect(page.getByText("Se muestran 4 de 7 Events. Mostrar todos")).toBeVisible();
  await button(page, s.showAll).click();
  await expect(events(page)).toHaveCount(7);
});

test("the list turns around only with a press that goes forward, and nothing crosses the line", async ({
  page,
}) => {
  const entries = memory(page).getByRole("listitem");
  const motion = () =>
    entries.evaluateAll((all) =>
      all.map((one) => getComputedStyle(one).animationName.replace(/^.*_/, "")),
    );
  const still = ["none", "none", "none"];
  const press = async () => {
    await page.goto(at("card-declined", 4));
    await button(page, "refundCard").click();
    await button(page, "Dejar que el código siga").click();
    await expect(shows(page, 5)).toBeVisible();
  };
  // Each end comes from the other, and the one between them stays.
  await press();
  expect(await motion()).toEqual(["turn", "none", "turn"]);
  await expect(page.locator("[data-flight]")).toHaveCount(0);

  // Not on the way back to it, from a link, nor with reduced motion.
  await button(page, "Dejar que refundCard termine").click();
  await button(page, s.back).click();
  await expect(shows(page, 5)).toBeVisible();
  expect(await motion()).toEqual(still);
  await page.goto(at("card-declined", 5));
  await expect(shows(page, 5)).toBeVisible();
  expect(await motion()).toEqual(still);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await forget(page);
  await press();
  expect(await motion()).toEqual(still);
});

test("the list and the other systems are seen together with what the step did", async ({
  page,
}) => {
  // In either language.
  const other = page.getByRole("group", { name: /^(Afuera de Temporal|Outside of Temporal)$/ });
  const parts = [story(page), other, memory(page)];
  const seen = async (all: Locator[], bottom: number) => {
    for (const part of all) {
      const { y, height } = (await part.boundingBox())!;
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y + height).toBeLessThanOrEqual(bottom);
    }
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [1280, 900],
    [375, 812],
  ])
    for (const path of [practice, practice.replace("es", "en")]) {
      await page.setViewportSize({ width, height });
      // Pressed from the step before, that is where the page goes.
      await page.goto(`${path}?undo=card-declined&step=7`);
      await expect(shows(page, 7)).toBeVisible();
      await buttons(page).first().click();
      await expect(shows(page, 8)).toBeVisible();
      // The three of the list too, where it takes only the rows it fills.
      await expect(memory(page).getByRole("listitem").filter({ visible: true })).toHaveCount(3);
      const controls = (await page.locator("[class*='_controls']").boundingBox())!;
      const last = events(page).filter({ hasText: "ActivityTaskCompleted" }).last();
      // On a phone, over what the sticky controls cover. The code goes under the
      // list there, and beside the other systems on a desktop.
      if (width < 832) await seen(parts, controls.y);
      else await seen([...parts, page.locator("pre"), last], height);
      const [systems, list, listing] = await Promise.all(
        [other, memory(page), page.locator("pre")].map(async (part) => (await part.boundingBox())!),
      );
      if (width < 832) {
        expect(systems.y + systems.height).toBeLessThan(list.y);
        expect(list.y + list.height).toBeLessThanOrEqual(listing.y);
      } else {
        expect(systems.x + systems.width).toBeLessThan(listing.x);
        expect(listing.y + listing.height).toBeLessThanOrEqual(list.y);
      }
    }
});

test("the button that starts the repair is in view on a laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const path of [practice, practice.replace("es", "en")]) {
    await page.goto(path);
    await expect(shows(page, 0)).toBeVisible();
    await expect(buttons(page).first()).toBeInViewport({ ratio: 1 });
  }
});

// Where the code has a window, on a phone: the lines that run or were just marked.
const inWindow = (page: Page) =>
  page.evaluate(async () => {
    // The window moves as the step is drawn.
    await new Promise((drawn) => requestAnimationFrame(() => setTimeout(drawn)));
    const box = (part: Element) => part.getBoundingClientRect();
    const view = document.querySelector("[data-scenario] pre")!;
    const marks = view.querySelectorAll("[data-active] > svg, [data-fresh], [data-soon]");
    const lines = [...marks].map((mark) => box(mark.parentElement!));
    const last = lines.at(-1)!;
    return {
      // What is seen in the window over the first and the last one, and under it,
      // before its end and before the sticky controls.
      first: lines[0].top - box(view).top,
      over: last.top - box(view).top,
      under: box(view).bottom - last.bottom,
      free: box(document.querySelector("[class*='_controls']")!).top - last.bottom,
    };
  });

for (const lang of ["es", "en"])
  for (const height of [812, 667])
    test(`${lang}: on a phone ${height} pixels high, every line a press marks is seen in the code, over the button`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: 375, height });
      await page.goto(practice.replace("es", lang));
      await expect(shows(page, 0)).toBeVisible();
      // From the first press of the first failure to the end of the third.
      const explanation = page
        .locator("[data-scenario]")
        .getByRole("link", { name: /^(Leer|Read) / });
      for (let press = 1; !(await explanation.count()); press++) {
        const pressed = await told.press(page, 0);
        const { first, under, free } = await inWindow(page);
        const when = `press ${press}: ${pressed}`;
        expect(first, when).toBeGreaterThanOrEqual(0);
        expect(under, when).toBeGreaterThanOrEqual(0);
        expect(free, when).toBeGreaterThanOrEqual(0);
      }
    });

test("on a phone the code has a window, that finds its line again when the phone turns", async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(at("card-declined", 7));
  await expect(shows(page, 7)).toBeVisible();
  const listing = page.locator("[data-scenario] pre");
  // It moves with the keyboard too.
  await expect(listing).toHaveAttribute("tabindex", "0");
  // Without the names of the columns over it, each number says what it is.
  const number = listing.locator("[data-active] > :nth-child(2)");
  await expect(number).toHaveText("35");
  expect(await number.evaluate((one) => getComputedStyle(one, "::before").content)).toBe('"Event "');
  // Where there is room, a line has the two rows that come before it.
  const { over } = await inWindow(page);
  expect(over).toBeCloseTo(42, 0);
  // All of it is seen, and there is nothing to move.
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(listing).not.toHaveAttribute("tabindex");
  expect(await listing.evaluate((pre) => pre.scrollHeight - pre.clientHeight)).toBe(0);
  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(async () => (await inWindow(page)).over).toBe(over);
  expect(errors).toEqual([]);
});

test("a square is full only while there is something to let go of", async ({ page }) => {
  await page.goto(at("card-declined", 7));
  await expect(shows(page, 7)).toBeVisible();
  const full = await world(page)
    .locator("[data-held]")
    .evaluateAll((all) =>
      all
        .filter((one) => getComputedStyle(one, "::before").backgroundColor !== "rgba(0, 0, 0, 0)")
        .map((one) => one.textContent),
    );
  expect(full).toEqual(["Repuesto reservado"]);
});

test("a broken URL starts at step 0", async ({ page }) => {
  for (const search of [
    "?undo=reorder&step=2",
    "?undo=lost-answer-after&step=6",
    "?cut=lost-answer-after&step=2",
  ]) {
    await page.goto(practice + search);
    await expect(shows(page, 0)).toBeVisible();
    await expect(story(page)).toHaveText(`Paso 0 de 9. ${said(s.stories["card-declined"][0])}`);
  }
});

test("the keyboard alone goes through a failure", async ({ page }) => {
  await page.goto(at("lost-answer-after", 1));
  await button(page, "Cortar la conexión").focus();
  await page.keyboard.press("Enter");
  await expect(question(page, "lost-answer-after")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  for (const press of ["Dejar pasar los reintentos", "Dejar que el código siga"]) {
    await expect(button(page, press)).toBeFocused();
    await page.keyboard.press("Enter");
  }
  await expect(button(page, "Dejar que el código termine")).toBeFocused();
  await expect(story(page)).toContainText("Predijiste “reservado”, y así fue");
});

test("speaks English, and keeps the step when the language changes", async ({ page }) => {
  await page.goto(at("card-declined", 6));
  await page.getByRole("link", { name: "EN, English" }).click();
  await expect(page).toHaveURL(/\/en\/learn\/saga\/practice\/\?undo=card-declined&step=6$/);
  await expect(story(page)).toHaveText(
    `Step 6 of 9. ${said(en.saga.stories["card-declined"][6])}`,
  );
  await expect(shows(page, 6)).toBeVisible();
  await expect(memory(page)).toHaveText(
    "Memory: undo reversedrefundCard donecancelTechnician in progressreleasePart written down",
  );
  const other = page.getByRole("group", { name: "Outside of Temporal" });
  await expect(other.getByRole("listitem")).toHaveText([
    "SupplierPart reserved",
    "TechnicianVisit booked",
    "Payment systemCard declined",
  ]);
  await expect(page.getByRole("img", { name: "Event 29: in progress" })).toBeVisible();
  await expect(page.getByText("The refund finished")).toBeVisible();
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  test("without JavaScript the three failures are read in full, and nothing is left to press", async ({
    page,
  }) => {
    for (const [path, stories, first, last, noScript] of [
      [
        practice,
        s.stories,
        "Falla 1 de 3: tarjeta rechazada",
        "Resultado: undo vacía, repuesto reservado",
        s.noScript,
      ],
      [
        practice.replace("es", "en"),
        en.saga.stories,
        "Failure 1 of 3: card declined",
        "Result: undo is empty, part reserved",
        en.simulator.noScript,
      ],
    ] as const) {
      await page.goto(path);
      const root = page.locator("[data-scenario]");
      await expect(root.getByText(noScript, { exact: true })).toBeVisible();
      for (const role of ["button", "radio", "link"] as const)
        await expect(root.getByRole(role)).toHaveCount(0);
      const transcript = root.locator("details").last();
      await transcript.locator("summary").click();
      const runs = transcript.locator("ol");
      await expect(runs).toHaveCount(3);
      for (const [index, run] of Object.values(stories).entries())
        await expect(runs.nth(index).locator("> li")).toHaveText(run.map((step) => said(step)));
      await expect(transcript.locator("> p").first()).toHaveText(first);
      await expect(transcript.locator("> p").last()).toHaveText(last);
      // What was there before the first step is still drawn.
      await expect(lines(page).locator("> :nth-child(3)")).toHaveText(before);
      const other = root.getByRole("group", { name: /^(Afuera de Temporal|Outside of Temporal)$/ });
      await expect(other.getByRole("listitem").first()).toHaveText(
        /^(ProveedorNada reservado|SupplierNothing reserved)$/,
      );
    }
  });
});

for (const [path, width] of [
  [at("card-declined", 6), 320],
  [at("card-declined", 6), 1440],
  ["/en/learn/saga/practice/?undo=lost-answer-after&step=2", 320],
  ["/en/learn/saga/practice/?undo=lost-answer-after&step=2", 1440],
] as const)
  test(`${path} is accessible and fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);
    await expect(shows(page, Number(path.at(-1)))).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).setLegacyMode().analyze();
    expect(violations).toEqual([]);
  });

test("on a phone, a line of the Workflow that does not fit goes on below, beside its marks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [failure, step, visible] of [
    // No room for what is around the steps, nor for those that a failure of the
    // first one leaves out.
    ["card-declined", 8, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14]],
    ["lost-answer-before", 5, [2, 3, 4, 9, 10, 11, 12, 14]],
  ] as const) {
    await page.goto(at(failure, step));
    await expect(shows(page, step)).toBeVisible();
    const all = await phoneCode(page);
    expect(all.map(({ rows }) => rows.join(""))).toEqual(visible.map((line) => before[line]));
    for (const line of all.filter(({ rows }) => rows.length > 1)) expect(line.further).toBe(true);
    expect(all.every(({ marks, inside, behind }) => marks && inside && behind)).toBe(true);
  }
});

// The rest of the lesson.

test("the explanation marks the three lines that move, and nothing else tells the versions apart", async ({
  page,
}) => {
  for (const [lang, word] of [
    ["es", "movida"],
    ["en", "moved"],
  ]) {
    await page.goto(`/${lang}/learn/saga/explanation/`);
    const listing = (name: string) =>
      page
        .getByRole("figure")
        .filter({ hasText: `workflows.ts · ${name}` })
        .locator("pre code > span");
    const bar = page.getByRole("img", { name: word, exact: true });
    await expect(listing("repairWorkflow").filter({ has: bar })).toHaveCount(0);
    const moves = listing("registerAfterWorkflow").filter({ has: bar });
    await expect(moves).toHaveText(moved.map((line) => after[line].trim()));
    // Each one is a line below where it was: back in its place, it is the first version.
    const [first, second] = await Promise.all(
      ["repairWorkflow", "registerAfterWorkflow"].map((name) => listing(name).allTextContents()),
    );
    for (const text of await moves.allTextContents()) {
      const line = second.indexOf(text);
      second.splice(line - 1, 2, text, second[line - 1]);
    }
    expect(second.slice(1)).toEqual(first.slice(1));
  }
});

test("the recap asks and keeps each answer closed, and its solution undoes the steps in the order it says", async ({
  page,
}) => {
  const file = (name: string) => readFileSync(`examples/saga/${name}`, "utf8");
  for (const [lang, result, solution, asks] of [
    ["es", "Ver el resultado", "Ver una solución", ["¿cómo quedó el repuesto?", "¿Qué muestra ahora curl?"]],
    ["en", "See the result", "See a solution", ["how did the part end up?", "What does curl show now?"]],
  ] as const) {
    await page.goto(`/${lang}/learn/saga/recap/`);
    const closed = page.getByRole("main").locator("details");
    await expect(closed.locator("summary")).toHaveText([result, result, solution, result]);

    const steps = page.locator("main ol", { hasText: "supplier.ts" }).first().locator(":scope > li");
    await expect(steps).toHaveCount(6);
    for (const [index, status] of ["released", "reserved"].entries()) {
      const step = steps.nth(4 + index);
      await expect(step.locator("> p")).toContainText(asks[index]);
      const shown = step.getByText(`"status":"${status}"`, { exact: true });
      await expect(shown).toBeHidden();
      await step.locator("summary").click();
      await expect(shown).toBeVisible();
    }

    // Two Activities the example already has, where the solution says.
    const answer = closed.nth(2);
    const added = (await answer.locator("pre").textContent())!;
    const [, undoes, books] = added.match(/^undo\.push\(\(\) => (\w+)\(id\)\);\nawait (\w+)\(id\);\s*$/)!;
    for (const name of [undoes, books])
      expect(file("activities.ts")).toContain(`export async function ${name}(`);
    await expect(answer.locator("p code")).toHaveText("refundCard");
    const solved = file("workflows.ts")
      .split("export async function ")
      .find((each) => each.startsWith("repairWorkflow("))!
      .replace("undo.push(() => refundCard(id));", `${added}$&`);
    const undone = [...solved.matchAll(/undo\.push\(\(\) => (\w+)/g)].map(([, name]) => name).reverse();
    expect(undone).toHaveLength(4);
    await expect(closed.nth(3).locator("p code")).toHaveText([...undone, "catch"]);
  }
});
