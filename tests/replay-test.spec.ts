import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import seventeen from "../src/simulator/histories/repair-17.json";
import eighteen from "../src/simulator/histories/repair-18.json";
import { buttons, events, memory, results, said, shows, story } from "./story";
import { expect, forget, phoneCode, test } from "./test";

type Repair = "repair-17" | "repair-18";
type Event = { id: number; type: string; activity?: string; result?: number };
const histories: Record<Repair, Event[]> = { "repair-17": seventeen, "repair-18": eighteen };
const practice = "/es/learn/replay-in-ci/practice/";
const at = (change: Change, step: number) => `${practice}?replay=${change}&step=${step}`;
const s = { ...es.simulator, ...es.replayTest };

const orderPart = "  await orderPart(id);";
const chargeCard = "  await chargeCard(id, price);";
const wait = "  if (!(await condition(() => approved, '3 days'))) {…}";
// repairWorkflow, with what its two inner blocks hold left out.
const workflow = (...steps: string[]) => [
  "export async function repairWorkflow(id: string): Promise<string> {",
  "  let approved = false;",
  "  setHandler(approve, () => {…});",
  "  const price = await createQuote(id);",
  ...steps,
  "  return 'repaired';",
  "}",
];
const original = workflow(wait, orderPart, chargeCard);
const code = {
  "order-first": workflow(orderPart, wait, chargeCard),
  "charge-first": workflow(wait, chargeCard, orderPart),
  "higher-price": workflow(wait, orderPart, "  await chargeCard(id, price + 15);"),
};
type Change = keyof typeof code;
const changes = Object.keys(code) as Change[];
// The line of each change, where it was and where it is.
const changed = { "order-first": [5, 4], "charge-first": [6, 5], "higher-price": [6, 6] };

type Step = {
  status: string;
  // The history in sight, when it is not the longer one.
  repair?: Repair;
  // The line of the code that asks for something, the Event of the history in
  // its place and, if the replay goes on, the one that keeps what it got.
  line?: number;
  compared?: [id: number, same: boolean];
  reading?: number;
  press: string;
  hint?: string;
};

const ready: Step = { status: "Código original", press: "Ejecutar npm test con el cambio" };
const tested: Step = {
  status: "npm test terminó",
  press: "Ejecutar replay.ts",
  hint: "replay.ts ejecuta el código nuevo contra cada historial.",
};
// The replay goes on with the next thing the code asks for.
const goes = (repair: Repair, line: number, id: number, reading: number, next: string): Step => ({
  status: `replay.ts: ${repair}.json`,
  repair,
  line,
  compared: [id, true],
  reading,
  press: `Dejar que el código llegue a ${next}`,
});
// Or that history ends, or is not the same.
const ends = (repair: Repair, line: number, id: number, same: boolean): Step => ({
  status: `${same ? "ok" : "FAIL"} ${repair}.json`,
  repair,
  line,
  compared: [id, same],
  press: repair === "repair-17" ? "Seguir con repair-18" : "Dejar que replay.ts termine",
});
const done = (press: string): Step => ({ status: "replay.ts terminó", press });

const scenarios: Record<Change, Step[]> = {
  "order-first": [
    ready,
    tested,
    goes("repair-17", 3, 5, 7, "orderPart"),
    ends("repair-17", 4, 11, false),
    goes("repair-18", 3, 5, 7, "orderPart"),
    ends("repair-18", 4, 11, false),
    done("Probar el cambio B"),
  ],
  "charge-first": [
    ready,
    tested,
    goes("repair-17", 3, 5, 7, "la espera"),
    ends("repair-17", 4, 11, true),
    goes("repair-18", 3, 5, 7, "la espera"),
    goes("repair-18", 4, 11, 12, "chargeCard"),
    ends("repair-18", 5, 17, false),
    done("Probar el cambio C"),
  ],
  "higher-price": [
    ready,
    tested,
    goes("repair-17", 3, 5, 7, "la espera"),
    ends("repair-17", 4, 11, true),
    goes("repair-18", 3, 5, 7, "la espera"),
    goes("repair-18", 4, 11, 12, "orderPart"),
    goes("repair-18", 5, 17, 19, "chargeCard"),
    ends("repair-18", 6, 23, true),
    done("Probar el cambio A"),
  ],
};
// What was predicted is settled when the replay of the second one ends.
const settled = (change: Change) => scenarios[change].length - 2;

const answers = ["Ninguno", "Solo repair-17", "Solo repair-18", "Los dos"];
const verdicts: Record<Change, RegExp[]> = {
  "order-first": [
    /^Predijiste “ninguno”\. Fallan los dos: /,
    /^Predijiste solo repair-17\. También falla repair-18: /,
    /^Predijiste solo repair-18\. También falla repair-17: /,
    /^Predijiste los dos, y así fue: /,
  ],
  "charge-first": [
    /^Predijiste “ninguno”\. Falla repair-18: /,
    /^Predijiste solo repair-17\. Pasa: .+ Falla repair-18, /,
    /^Predijiste solo repair-18, y así fue: /,
    /^Predijiste los dos\. repair-17 pasa: /,
  ],
  "higher-price": [
    /^Predijiste “ninguno”, y así fue: /,
    /^Predijiste solo repair-17\. Pasan los dos: /,
    /^Predijiste solo repair-18\. .+ el replay no compara los datos\.$/,
    /^Predijiste los dos\. El replay no compara los montos: /,
  ],
};

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const simulator = (page: Page) => page.getByRole("group", { name: s.label });
const moments = (page: Page) =>
  page.getByRole("group", { name: "¿Qué cambio probás antes de desplegar?" });
const back = (page: Page) => button(page, s.back);
// Under the simulator there is more code: the outputs of both tests.
const lines = (page: Page) => page.locator("[data-scenario] pre code > span");
const title = (page: Page) => page.locator("caption div > span").first();

// "3 repair-17: coincide, Event 5": the line, and what each history had there.
const marksOf = (page: Page) =>
  lines(page).evaluateAll((all) =>
    all.flatMap((line, index) =>
      [...line.querySelectorAll(":scope > span > svg")].map(
        (mark) => `${index} ${mark.getAttribute("aria-label")} ${mark.parentElement!.textContent}`,
      ),
    ),
  );

const says = (same: boolean) => (same ? "coincide" : "no coincide");

// The main Events, as plain rows: what happened, what it keeps and its state.
// No step brings a new one: both histories are whole from the start.
const rows = (page: Page) =>
  events(page).evaluateAll((all) =>
    all.map((row) => {
      const [id, event, state] = row.querySelectorAll("td");
      const [text, kept] = event.querySelectorAll(":scope > div > span");
      return [id, text, kept, state].map((part) => part?.textContent ?? "");
    }),
  );

const states = {
  Started: "Iniciado",
  Scheduled: "Programado",
  Completed: "Completado",
  Signaled: "Recibido",
  Canceled: "Cancelado",
};

function expectedRows({ repair = "repair-18", compared, reading }: Step) {
  return histories[repair]
    .filter(({ type }) => !/WorkflowTask|TaskStarted/.test(type))
    .map(({ id, type, activity, result }) => {
      const text = s.events[(activity ? `${type} ${activity}` : type) as keyof typeof s.events];
      const state = Object.entries(states).find(([suffix]) => type.endsWith(suffix))![1];
      const now =
        id === compared?.[0]
          ? compared[1]
            ? "Coincide"
            : "No coincide"
          : id === reading
            ? "Se lee ahora"
            : state;
      return [String(id), text, result ? `Resultado: ${result}` : "", now];
    });
}

for (const change of changes)
  test(`tells what both tests did when the change is "${change}"`, async ({ page }) => {
    const steps = scenarios[change];
    expect(s.stories[change]).toHaveLength(steps.length);
    expect(en.replayTest.stories[change]).toHaveLength(steps.length);
    const [answer] = answers;
    const { verdict } = s.predictions[change].answers[0];
    const marks: string[] = [];

    await page.goto(at(change, 0));
    for (const [index, step] of steps.entries()) {
      const before = steps[index - 1] as Step | undefined;
      if (index === 1) {
        await expect(buttons(page)).toHaveText([...answers, s.previous]);
        await button(page, answer).click();
      }
      // The step, whole, is what a screen reader says.
      const end = index === steps.length - 1 ? "Resultados: 1 de 3." : "";
      const told = said(s.stories[change][index], index === settled(change) ? verdict : undefined);
      await expect(story(page)).toHaveText(`Paso ${index} de ${steps.length - 1}. ${told}${end}`);
      await expect(shows(page, index)).toBeVisible();
      // What runs, in a box when the step changed it.
      const status = page.locator("[data-empty] > div > span").first();
      await expect(status).toHaveText(step.status);
      await expect(status.and(page.locator("[data-fresh]"))).toHaveCount(
        before && before.status !== step.status ? 1 : 0,
      );

      // The code, before the change and with it, and the line that changed.
      const version = before ? code[change] : original;
      await expect(lines(page).locator("> :nth-child(3)")).toHaveText(version);
      const mark = page.getByRole("img", { name: s.changed, exact: true });
      await expect(lines(page).filter({ has: mark }).locator("> :nth-child(3)")).toHaveText(
        before ? [version[changed[change][1]]] : [],
      );
      await expect(page.locator("[data-active] > :nth-child(3)")).toHaveText(
        step.line ? [version[step.line]] : [],
      );

      // Beside it, the Event each history had in its place. Only the last one is new.
      if (step.compared) {
        const [id, same] = step.compared;
        marks.push(`${step.line} ${step.repair}: ${says(same)}, Event ${id}`);
      }
      expect((await marksOf(page)).toSorted()).toEqual(marks.toSorted());
      const word = lines(page).locator("[data-word]:not([data-soon])");
      await expect(word).toHaveCount(step.compared ? 1 : 0);
      if (step.compared) {
        await expect(word).toHaveAttribute("data-word", says(step.compared[1]));
        await expect(word.and(page.locator("[data-active] *"))).toHaveCount(1);
      }

      // The history in sight, and its file in a box when it is another one.
      const file = (one?: Step) => `${one?.repair ?? "repair-18"}.json`;
      await expect(title(page)).toHaveText(`Historial guardado en ${file(step)}`);
      await expect(title(page).locator("[data-fresh]")).toHaveText(
        before && file(before) !== file(step) ? [file(step)] : [],
      );
      expect(await rows(page)).toEqual(expectedRows(step));
      await expect(page.locator("tr[data-same] td:first-child")).toHaveText(
        step.compared ? [String(step.compared[0])] : [],
      );
      await expect(page.locator("tr[data-reading=true] td:first-child")).toHaveText(
        step.reading ? [String(step.reading)] : [],
      );

      // Each replay starts over: price comes up from its own history.
      const recalled = step.reading === 7;
      await expect(memory(page)).toHaveText(
        `Memoria: ${index > 1 ? "price = 120 del Event 7" : "nada todavía"}`,
      );
      await expect(page.locator("[data-stop=memory][data-fresh]")).toHaveCount(recalled ? 1 : 0);
      await expect(page.locator("[data-kind] > code")).toHaveText(recalled ? ["120"] : []);
      await expect(page.locator("[data-flight=recall]")).toHaveCount(recalled ? 1 : 0);
      // A saved value would leave from the call that returned it.
      await expect(page.locator("[data-stop=source]")).toHaveText([version[3]]);

      // What was predicted stays in sight until it is known.
      await expect(buttons(page)).toHaveText(before ? [step.press, s.previous] : [step.press]);
      const predicted = index && index < settled(change) ? `Predijiste: “${answer}”.` : "";
      await expect(button(page, step.press)).toHaveAccessibleDescription(
        [predicted, step.hint].filter(Boolean).join(" "),
      );
      if (index < steps.length - 1) await button(page, step.press).click();
    }
  });

test("goes through the histories that replay.ts reads, as the service recorded them", () => {
  // What the CLI exported: the data of each Event, and what an Activity got and gave, encoded.
  type Kept = { payloads: { data: string }[] };
  type Data = {
    activityType?: { name: string };
    scheduledEventId?: string;
    input?: Kept;
    result?: Kept;
  };
  type Exported = { eventId: string; eventType: string; [data: `${string}Attributes`]: Data };
  const decoded = (kept: Kept, index: number) =>
    JSON.parse(Buffer.from(kept.payloads[index].data, "base64").toString());

  for (const repair of ["repair-17", "repair-18"] as const) {
    const { events }: { events: Exported[] } = JSON.parse(
      readFileSync(`examples/replay-in-ci/histories/${repair}.json`, "utf8"),
    );
    const data = events.map(
      (event) => Object.values(event).find((part): part is Data => typeof part === "object")!,
    );
    expect(histories[repair]).toHaveLength(events.length);
    for (const [index, { id, type, activity, result }] of histories[repair].entries()) {
      const { eventId, eventType } = events[index];
      expect(id).toBe(Number(eventId));
      expect(`EVENT_TYPE${type.replace(/[A-Z]/g, "_$&").toUpperCase()}`).toBe(eventType);
      if (!type.startsWith("Activity")) continue;
      const scheduled = data[Number(data[index].scheduledEventId ?? id) - 1];
      expect(activity).toBe(scheduled.activityType!.name);
      // The one that returns something is createQuote.
      if (result) expect(result).toBe(decoded(data[index].result!, 0));
      expect(Boolean(result)).toBe(type.endsWith("Completed") && activity === "createQuote");
    }
    // The amount that the story and the row of Event 23 say.
    if (repair === "repair-18") expect(decoded(data[22].input!, 1)).toBe(120);
  }
  // Repair 17 is the same as far as it got.
  expect(eighteen.slice(0, seventeen.length)).toEqual(seventeen);
  expect(seventeen.at(-1)).toEqual({ id: 11, type: "TimerStarted" });
});

test("shows the code that replay.ts tests, and closes only what no change touches", () => {
  const folder = "examples/replay-in-ci";
  const versions = Object.entries({
    "workflows.ts": original,
    ...Object.fromEntries(changes.map((change) => [`changes/${change}.ts`, code[change]])),
  }).map(([file, shown]) => {
    const [body] = readFileSync(`${folder}/${file}`, "utf8").match(
      /^export async function repairWorkflow[\s\S]*?\n\}$/m,
    )!;
    const inner = /\{\n( {4}.*\n)+ {2}\}/g;
    expect(body.replace(inner, "{…}").split("\n"), file).toEqual(shown);
    return body.match(inner);
  });
  expect(versions).toHaveLength(4);
  for (const closed of versions) expect(closed).toEqual(versions[0]);
  expect(versions[0]).toHaveLength(2);
});

test("each change leaves its result, and after the last one comes the explanation", async ({
  page,
}) => {
  await page.goto(practice);
  await expect(moments(page).getByRole("radio", { checked: true })).toHaveAccessibleName(
    /^Cambio\sA: pedir el repuesto antes/,
  );
  const untried = "Sin probar";
  const all = [
    "Falla el replay de los dos, en el Event 11",
    "Falla el replay de repair-18, en el Event 17",
    "Solo falla npm test",
  ];
  for (const [index, change] of changes.entries()) {
    await expect(page).toHaveURL(index ? new RegExp(`replay=${change}&step=0$`) : practice);
    for (const [step, { press }] of scenarios[change].slice(0, -1).entries()) {
      await expect(results(page).nth(index)).toHaveText(untried);
      if (step === 1) await button(page, answers[3]).click();
      await button(page, press).click();
    }
    await expect(results(page)).toHaveText(all.map((text, at) => (at <= index ? text : untried)));
    if (index < 2) await button(page, scenarios[change].at(-1)!.press).click();
  }
  await expect(page.getByRole("table", { name: "Resultados" }).getByRole("cell")).toHaveText(all);
  const explanation = simulator(page).getByRole("link", { name: "Leer la explicación" });
  await expect(explanation).toBeFocused();
  await expect(explanation).toHaveAccessibleDescription(
    "npm test prueba una reparación nueva: solo falló con C. El replay prueba si las que ya empezaron pueden seguir, y solo hasta donde llegó cada historial.",
  );
  await explanation.click();
  await expect(page).toHaveURL(/\/es\/learn\/replay-in-ci\/explanation\/$/);
});

for (const change of changes)
  test(`each prediction is told what came of it, when the change is "${change}"`, async ({
    page,
  }) => {
    const last = story(page).locator("p").last();
    for (const [index, answer] of answers.entries()) {
      await page.goto(at(change, 1));
      await expect(
        page.getByRole("group", { name: "¿Con qué historiales falla replay.ts?" }),
      ).toBeVisible();
      await button(page, answer).click();
      // Not a word of it until it happens, nor after.
      for (let step = 1; step <= settled(change) + 1; step++) {
        const why = s.stories[change][step].why!;
        await expect(last).toHaveText(step === settled(change) ? verdicts[change][index] : why);
        await button(page, scenarios[change][step].press).click();
      }
      await forget(page);
    }
  });

test("before it is tested, the code shows what the change will touch", async ({ page }) => {
  await page.goto(practice);
  for (const [index, change] of changes.entries()) {
    await moments(page).getByRole("radio").nth(index).check();
    const soon = page.getByRole("img", { name: s.preview[change], exact: true });
    await expect(lines(page).filter({ has: soon }).locator("> :nth-child(3)")).toHaveText([
      original[changed[change][0]],
    ]);
  }
  // The charge, and no other line, keeps the room that change C needs.
  const longer = page.locator("[class*='_longer']");
  await expect(lines(page).filter({ has: longer }).locator("> :nth-child(3)")).toHaveText([
    chargeCard,
  ]);
  await button(page, ready.press).click();
  await expect(page.locator("[data-soon]")).toHaveCount(0);
});

test("says what the marks, the columns and the closed blocks are, and names the file", async ({
  page,
}) => {
  await page.goto(practice);
  const [columns, legend] = [0, 1].map((place) =>
    page.locator("[data-empty] > p[aria-hidden]").nth(place),
  );
  await expect(columns.locator("span")).toHaveText(["17", "18"]);
  await expect(legend.locator("> span:visible")).toHaveText([
    "coincide",
    "no coincide",
    "línea cambiada",
    "17 y 18: reparaciones",
    "{…} sin cambios",
  ]);
  await expect(simulator(page).locator("pre")).toHaveAttribute("aria-label", "workflows.ts");
  await page.goto(at("charge-first", 6));
  await expect(shows(page, 6)).toBeVisible();
  // Among the steps, the one where the code is another.
  await expect(page.getByRole("radio", { name: /, cambio$/ })).toHaveAccessibleName(
    "Paso 1, cambio",
  );
  // The number of an Event goes under that of its repair, after its mark.
  const places = await lines(page)
    .locator("svg[aria-label^='repair-1']")
    .evaluateAll((marks) => {
      const [first, second] = document.querySelectorAll(
        "[data-empty] > p[aria-hidden]:first-of-type > span",
      );
      const left = (part: Element) => part.getBoundingClientRect().left;
      return marks.map((mark) => [
        mark.getAttribute("aria-label")!.slice(0, 9),
        left(mark) < left(second) - 1 ? first.textContent : second.textContent,
      ]);
    });
  expect(places).toHaveLength(5);
  for (const [repair, column] of places) expect(repair).toBe(`repair-${column}`);
});

test("shows the 29 Events of the longer history on request, each with its name and state", async ({
  page,
}) => {
  const ids = () => events(page).locator("td:first-child").allTextContents();
  await page.goto(at("higher-price", 0));
  expect(await ids()).toEqual(["1", "5", "7", "11", "12", "16", "17", "19", "23", "25", "29"]);
  await expect(page.getByText("Se muestran 11 de 29 Events. Mostrar todos")).toBeVisible();
  // The two states that no other simulator has: what arrived is drawn as what was
  // done, and what was canceled has a drawing of its own. The circle is always there.
  const drawing = (type: string) =>
    events(page)
      .filter({ hasText: type })
      .first()
      .locator("td:last-child svg path")
      .evaluateAll((paths) => paths.map((path) => path.getAttribute("d")));
  expect(await drawing("ActivityTaskScheduled")).toEqual([]);
  const [started, completed, canceled] = await Promise.all(
    ["TimerStarted", "WorkflowExecutionCompleted", "TimerCanceled"].map(drawing),
  );
  for (const own of [started, completed, canceled]) expect(own).toHaveLength(1);
  expect(new Set([started, completed, canceled].flat()).size).toBe(3);
  expect(await drawing("WorkflowExecutionSignaled")).toEqual(completed);

  await button(page, s.showAll).click();
  for (const [lang, t] of [
    ["es", s],
    ["en", { ...en.simulator, ...en.replayTest }],
  ] as const) {
    if (lang === "en") {
      await page.goto(at("higher-price", 0).replace("/es/", "/en/"));
      await button(page, t.showAll).click();
    }
    expect((await rows(page)).map(([id, text]) => [Number(id), text])).toEqual(
      eighteen.map(({ id, type, activity }: Event) => [
        id,
        t.events[(activity ? `${type} ${activity}` : type) as keyof typeof t.events],
      ]),
    );
  }
});

test("where a step compares, only the rows it speaks of are left, between how many are before and after", async ({
  page,
}) => {
  const ids = events(page).filter({ visible: true }).locator("td:first-child");
  const together = page.getByRole("button", { name: /^Otros? / });
  // A phone has room for the name of the file alone.
  const name = page.locator("caption div > span").filter({ visible: true }).first();
  for (const [width, height, called] of [
    [1280, 720, "Historial guardado en repair-18.json"],
    [375, 812, "repair-18.json"],
  ] as const) {
    await page.setViewportSize({ width, height });
    // All of it can be read before the first replay, and after the last one.
    for (const step of [0, 1, 8]) {
      await page.goto(at("higher-price", step));
      await expect(shows(page, step)).toBeVisible();
      await expect(ids).toHaveCount(11);
      await expect(together).toHaveCount(0);
    }
    for (const [step, seen, others] of [
      [5, ["11", "12"], ["Otros 3 Events", "Otros 6 Events"]],
      [6, ["17", "19"], ["Otros 6 Events", "Otros 3 Events"]],
      [7, ["23"], ["Otros 8 Events", "Otros 2 Events"]],
    ] as const) {
      await page.goto(at("higher-price", step));
      await expect(together).toHaveText([...others]);
      // The history goes on after what is compared.
      const places = await page
        .locator("[data-all] tbody tr")
        .filter({ visible: true })
        .evaluateAll((rows) => rows.map((row) => Boolean(row.querySelector("[aria-expanded]"))));
      expect(places).toEqual([true, ...seen.map(() => false), true]);
      await expect(ids).toHaveText([...seen]);
      await expect(name).toHaveText(called);
    }
    await together.last().click();
    await expect(ids).toHaveCount(11);
  }
});

test("the word beside the line that is compared never covers the code", async ({ page }) => {
  await page.goto(at("charge-first", 5));
  const word = page.locator("[data-active] [data-word]");
  await expect(word).toHaveAttribute("data-word", "coincide");
  // The wait is the longest line: it takes one row or two, and the word may have no room.
  const seen = [];
  for (const width of [640, 700, 760, 832, 833, 960, 1100, 1240, 1290, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    // Its box, and the part of each piece of the code that ends beyond its start,
    // in the same row.
    const covered = await word.evaluate((word) => {
      const box = word.getBoundingClientRect();
      if (!box.width) return null;
      const pieces = [...word.closest("[data-active]")!.querySelectorAll("[style*='--indent'] *")];
      return pieces
        .filter((piece) => !piece.children.length && piece.textContent.trim())
        .flatMap((piece) => [...piece.getClientRects()].map((part) => ({ part, piece })))
        .filter(
          ({ part }) =>
            part.right > box.left && part.bottom > box.top + 2 && part.top < box.bottom - 2,
        )
        .map(({ piece }) => piece.textContent);
    });
    if (!covered) continue;
    expect(covered, `at ${width}px`).toEqual([]);
    seen.push(width);
  }
  expect(seen).toContain(1440);
});

test("on a phone, the wait takes the rows it needs, beside the Events of both histories", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(at("charge-first", 5));
  // The page is first the one of step 0: its lines are read once it shows the step.
  await expect.poll(() => marksOf(page)).toHaveLength(4);
  const all = await phoneCode(page.locator("[data-scenario]"));
  // No room for the lines that ask for nothing.
  expect(all.map(({ rows }) => rows.join(""))).toEqual(code["charge-first"].slice(3, 7));
  expect(all[1].rows.length).toBeGreaterThan(1);
  for (const line of all)
    expect(line).toMatchObject({ further: true, marks: true, inside: true, behind: true });
});

// On a phone, the row of Event 7 was out of sight in the step before.
test("the value comes up from its Event, and starts once its way is measured", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(at("order-first", 3));
  const { early, far } = await button(page, "Seguir con repair-18").evaluate(async (next) => {
    const value = () => document.querySelector("[data-flight] > code");
    // A motion is drawn with the places it had when it started.
    let early = 0;
    const { setProperty } = CSSStyleDeclaration.prototype;
    CSSStyleDeclaration.prototype.setProperty = function (...place) {
      early += value()?.getAnimations().length ?? 0;
      setProperty.apply(this, place);
    };
    (next as HTMLElement).click();
    await new Promise(requestAnimationFrame);
    const keys = (value()!.getAnimations()[0].effect as KeyframeEffect).getKeyframes();
    const root = value()!.parentElement!.getBoundingClientRect();
    const far = (stop: string, { translate }: ComputedKeyframe) => {
      const { left, top } = document.querySelector(`[data-stop=${stop}]`)!.getBoundingClientRect();
      const [x, y] = String(translate).split(" ").map(parseFloat);
      return Math.max(Math.abs(root.left + x - left), Math.abs(root.top + y - top));
    };
    return { early, far: [far("stored", keys[0]), far("memory", keys.at(-1)!)] };
  });
  expect(early).toBe(0);
  for (const distance of far) expect(distance).toBeLessThanOrEqual(1);
});

test("a broken URL starts at step 0", async ({ page }) => {
  for (const search of [
    "?replay=nope&step=2",
    "?replay=order-first&step=7",
    "?change=order-first&step=2",
    "?replay=toString&step=1",
  ]) {
    await page.goto(practice + search);
    await expect(shows(page, 0)).toBeVisible();
    await expect(story(page)).toHaveText(`Paso 0 de 6. ${said(s.stories["order-first"][0])}`);
  }
});

test("the keyboard alone goes through a replay", async ({ page }) => {
  await page.goto(at("charge-first", 0));
  await button(page, ready.press).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group", { name: s.predictions["charge-first"].ask })).toBeFocused();
  for (const key of ["Tab", "Tab", "Tab", "Enter"]) await page.keyboard.press(key);
  for (const { press } of scenarios["charge-first"].slice(1, -1)) {
    await expect(button(page, press)).toBeFocused();
    await page.keyboard.press("Enter");
  }
  // The third answer, which was so.
  await back(page).focus();
  await page.keyboard.press("Enter");
  await expect(story(page)).toContainText("Predijiste solo repair-18, y así fue");
  await expect(back(page)).toBeFocused();
});

test("speaks English, and keeps the step when the language changes", async ({ page }) => {
  await page.goto(at("charge-first", 6));
  await page.getByRole("link", { name: "EN, English" }).click();
  await expect(page).toHaveURL(/\/en\/learn\/replay-in-ci\/practice\/\?replay=charge-first&step=6$/);
  await expect(story(page)).toHaveText(
    `Step 6 of 7. ${said(en.replayTest.stories["charge-first"][6])}`,
  );
  await expect(shows(page, 6)).toBeVisible();
  await expect(memory(page)).toHaveText("Memory: price = 120 from Event 7");
  await expect(title(page)).toHaveText("History saved in repair-18.json");
  await expect(page.locator("tr[data-same=false]")).toHaveText(
    /^17orderPart was requested.*Does not match$/,
  );
  await expect(page.locator("[data-empty] > div > span").first()).toHaveText("FAIL repair-18.json");
});

// What the code names is in its font, and a number stays with what it counts.
test("sets names, commands and files in the code font, and keeps each number with its word", async ({
  page,
}) => {
  const nbsp = "\u00a0";
  const did = () => story(page).locator("p").first().textContent();
  await page.goto(at("higher-price", 0));
  // The page is first the one of the first change.
  await expect.poll(did).toBe(`Falta probar el cambio${nbsp}C.`);
  expect(await story(page).textContent()).toContain(`chargeCard es el Event${nbsp}23, con`);
  for (const [step, names] of [
    [0, ["chargeCard", "chargeCard"]],
    [1, ["npm test", "chargeCard", "price + 15"]],
    [2, ["replay.ts", "repair-17", "createQuote", "createQuote", "price = 120"]],
    [7, ["chargeCard", "chargeCard", "chargeCard", "ok repair-18.json"]],
    [8, ["replay.ts", "npm test"]],
  ] as const) {
    await page.goto(at("higher-price", step));
    await expect(shows(page, step)).toBeVisible();
    await expect(story(page).locator("code")).toHaveText([...names]);
  }
  expect(await did()).toBe(`replay.ts terminó con código de salida${nbsp}0.`);
  // A command takes one row: in the story, in the table and under the change.
  await page.setViewportSize({ width: 320, height: 640 });
  const commands = page
    .locator("[data-scenario] code")
    .filter({ hasText: /^npm test$/, visible: true });
  const rows = (all: Element[]) =>
    all.map((one) => new Set([...one.getClientRects()].map(({ top }) => top)).size);
  expect(await commands.evaluateAll(rows)).toEqual([1, 1, 1]);
  // In English, the variable is also named alone.
  await page.goto(at("higher-price", 0).replace("es", "en"));
  await expect.poll(did).toBe(`Change${nbsp}C is still to be tested.`);
  await expect(story(page).locator("code")).toHaveText(["chargeCard", "price", "chargeCard"]);
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  test("without JavaScript the three runs are read in full, over the outputs, and nothing is left to press", async ({
    page,
  }) => {
    for (const [lang, t, first, last] of [
      ["es", s, "1 de 3, cambio A: pedir el repuesto antes", "Resultado: solo falla npm test"],
      [
        "en",
        { ...en.simulator, ...en.replayTest },
        "1 of 3, change A: order the part sooner",
        "Result: only npm test fails",
      ],
    ] as const) {
      await page.goto(practice.replace("es", lang));
      const root = page.locator("[data-scenario]");
      await expect(root.getByText(t.noScript, { exact: true })).toBeVisible();
      for (const role of ["button", "radio", "link"] as const)
        await expect(root.getByRole(role)).toHaveCount(0);
      // What there is before the first step: the code, and all of the longer history.
      await expect(story(page)).toContainText(t.stories["order-first"][0].did);
      await expect(root.getByText("chargeCard(id, price)")).toBeVisible();
      await expect(events(page).filter({ visible: true })).toHaveCount(11);

      const transcript = root.locator("details").last();
      await transcript.locator("summary").click();
      const runs = transcript.locator("ol");
      await expect(runs).toHaveCount(3);
      for (const [index, change] of changes.entries())
        await expect(runs.nth(index).locator("> li")).toHaveText(
          t.stories[change].map((told) => said(told)),
        );
      await expect(transcript.locator("> p").first()).toHaveText(first);
      await expect(transcript.locator("> p").last()).toHaveText(last);
    }
  });
});

// The Event where each replay of a change stops.
const stops = (change?: Change) =>
  (change ? scenarios[change] : []).flatMap(({ compared }) =>
    compared && !compared[1] ? [compared[0]] : [],
  );

test("the outputs under the simulator are those of the same three changes, and say at which Event a replay stops", async ({
  page,
}) => {
  for (const [lang, ask] of [
    ["es", "¿Qué cambio tiene el código?"],
    ["en", "Which change does the code have?"],
  ]) {
    await page.goto(practice.replace("es", lang));
    const group = page.getByRole("group", { name: ask });
    for (const [index, [test, seventeen, eighteen]] of [
      ["✔", "ok", "ok"],
      ["✔", "FAIL", "FAIL"],
      ["✔", "ok", "FAIL"],
      ["✖", "ok", "ok"],
    ].entries()) {
      await group.getByRole("radio").nth(index).check();
      const output = await group.locator("pre:visible").innerText();
      expect(output.match(/^[✔✖]/m)?.[0]).toBe(test);
      expect(output.match(/^(?:ok|FAIL) +repair-1[78]\.json$/gm)).toEqual([
        expect.stringMatching(new RegExp(`^${seventeen} +repair-17`)),
        expect.stringMatching(new RegExp(`^${eighteen} +repair-18`)),
      ]);
      const sentence = await group.locator("[data-name] > p:visible").innerText();
      const named = [...sentence.matchAll(/Event\s(\d+)/g)].map(([, id]) => Number(id));
      expect(new Set(named)).toEqual(new Set(stops(changes[index - 1])));
    }
  }
});

test("the recap tests the same three changes on your machine, and keeps what they give closed", async ({
  page,
}) => {
  // "The first two": the replay of the third one does not stop anywhere.
  expect(changes.map((change) => stops(change).length > 0)).toEqual([true, true, false]);
  for (const [lang, title, result] of [
    ["es", "Ver el resultado", /^Los dos primeros\./],
    ["en", "See the result", /^The first two\./],
  ] as const) {
    await page.goto(`/${lang}/learn/replay-in-ci/recap/`);
    const step = page.locator("main li", { has: page.locator("pre") });
    const commands = (await step.locator("pre").textContent())!;
    expect(commands.trim().split("\n")).toEqual(
      changes.map((change) => `node replay.ts changes/${change}.ts; echo $?`),
    );
    await expect(step.getByText(result)).toBeHidden();
    await step.getByText(title, { exact: true }).click();
    await expect(step.getByText(result)).toBeVisible();
  }
});

for (const [path, width] of [
  [at("order-first", 1), 320],
  [at("order-first", 1), 1440],
  [at("higher-price", 6).replace("/es/", "/en/"), 320],
  [at("higher-price", 6).replace("/es/", "/en/"), 1440],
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
