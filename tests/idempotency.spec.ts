import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import charges from "../src/simulator/histories/charges.json";
import lostAnswer from "../src/simulator/histories/lost-answer.json";
import lostRequest from "../src/simulator/histories/lost-request.json";
import withKey from "../src/simulator/histories/with-key.json";
import { buttons, events, memory, results, said, shows, story } from "./story";
import { expect, forget, phoneCode, test } from "./test";

type Event = {
  id: number;
  type: string;
  activity?: string;
  result?: string;
  attempt?: number;
  failure?: string;
};
const histories: Record<Loss, Event[]> = {
  "lost-answer": lostAnswer,
  "lost-request": lostRequest,
  "with-key": withKey,
};
type Loss = "lost-answer" | "lost-request" | "with-key";
const losses = Object.keys(histories) as Loss[];
const practice = "/es/learn/idempotency/practice/";
const at = (loss: Loss, step: number) => `${practice}?cut=${loss}&step=${step}`;
const s = { ...es.simulator, ...es.lostAnswer };

const plain = [
  "export async function chargeCard(repair: string) {",
  "  const response = await fetch(url, {",
  "    method: 'POST',",
  "    body: JSON.stringify({ repair, amount: 85 }),",
  "  });",
  "  const charge: Charge = await response.json();",
  "  return charge.id;",
  "}",
];
const keyed = [
  plain[0],
  "  const key = `repair-${repair}-charge`;",
  plain[1],
  plain[2],
  "    headers: { 'Idempotency-Key': key },",
  ...plain.slice(3),
];
// The line that sends the request, and the ones the key adds.
const request = { plain: 1, keyed: 2 };
const added = [1, 4];

type Step = {
  status: string;
  line?: boolean;
  // What each attempt did on the line that sends the request.
  marks: string[];
  saved: number;
  pending?: [string, string];
  // What the Worker got back.
  got?: string;
  // How many of the recorded charges the payment system has by then.
  charged: number;
  press: string;
  hint?: string;
};

function steps(loss: Loss): Step[] {
  const history = histories[loss];
  const result = history.find((event) => event.result)!.result!;
  const all = charges[loss].length;
  const first = loss === "lost-request" ? 0 : 1;
  return [
    {
      status: "Worker A, esperando",
      marks: [],
      saved: 0,
      charged: 0,
      press: "Iniciar el cobro",
      hint: "El servicio le da chargeCard al Worker A.",
    },
    {
      status: "Worker A, intento 1",
      line: true,
      marks: ["Intento 1: en curso"],
      saved: 5,
      pending: ["chargeCard, intento 1", "En curso"],
      charged: 0,
      press: "Cortar la conexión",
      hint:
        loss === "lost-request"
          ? "Se corta antes de que la solicitud llegue al sistema de pagos."
          : "Se corta después de que el sistema de pagos cobra.",
    },
    {
      status: "Worker A, con un error",
      marks: ["Intento 1: falló"],
      saved: 5,
      // The wait keeps its number: a no-break space.
      pending: ["chargeCard, intento 2", "En 5\u00a0segundos"],
      got: "fetch failed",
      charged: first,
      press: "Dejar pasar los 5 segundos",
      hint: "Esta Retry Policy espera 5 segundos antes del intento 2. El servicio cuenta ese tiempo.",
    },
    {
      status: "Worker A, intento 2",
      line: true,
      marks: ["Intento 1: falló", "Intento 2: en curso"],
      saved: 5,
      pending: ["chargeCard, intento 2", "En curso"],
      charged: first,
      press: "Dejar que chargeCard termine",
      hint: "Esta vez la conexión no se corta.",
    },
    {
      status: "Worker A, esperando",
      marks: ["Intento 1: falló", "Intento 2: ejecutado"],
      saved: 7,
      got: result,
      charged: all,
      press: "Dejar que el Workflow termine",
    },
    {
      status: "Terminado",
      marks: ["Intento 1: falló", "Intento 2: ejecutado"],
      saved: 11,
      got: result,
      charged: all,
      press: {
        "lost-answer": "Probar perdiendo la solicitud",
        "lost-request": "Probar con una clave de idempotencia",
        "with-key": "Probar perdiendo la respuesta",
      }[loss],
    },
  ];
}

// How many charges can be predicted, and what each answer is told when the
// charge is saved.
const answers = ["Ninguno", "1 cobro", "2 cobros"];
const verdicts: Record<Loss, RegExp[]> = {
  "lost-answer": [
    /^Predijiste ninguno\. Se perdió la respuesta, no el cobro: /,
    /^Predijiste 1\. El sistema de pagos no tiene cómo saber /,
    /^Predijiste 2, y así fue: /,
  ],
  "lost-request": [
    /^Predijiste ninguno\. El reintento sí llegó: /,
    /^Predijiste 1, y así fue: /,
    /^Predijiste 2\. El intento\s1 nunca llegó al sistema de pagos: /,
  ],
  "with-key": [
    /^Predijiste ninguno\. Se perdió la respuesta, no el cobro: /,
    /^Predijiste 1, y así fue: /,
    /^Predijiste 2\. Los dos intentos llevan la misma clave de idempotencia: /,
  ],
};

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const simulator = (page: Page) => page.getByRole("group", { name: s.label });
const narration = story;
const moments = (page: Page) => page.getByRole("group", { name: "¿Qué se pierde en la red?" });
const lines = (page: Page) => page.locator("pre code > span");
const question = (page: Page) =>
  page.getByRole("group", {
    name: "Temporal va a reintentar chargeCard. Al terminar, ¿cuántos cobros va a tener el cliente?",
  });
const payments = (page: Page) => page.getByRole("list", { name: "Cobros que hizo el sistema de pagos" });
const world = (page: Page) => page.getByRole("group", { name: "Sistema de pagos" });
const total = (page: Page) => page.getByText(/^Cobrado a la tarjeta:/);
// In its own place: the story says it too.
const nothing = (page: Page) => page.getByText(s.world.empty, { exact: true });

// "2 Intento 1: falló": the line, and what an attempt did on it.
const marksOf = (page: Page) =>
  lines(page).evaluateAll((all) =>
    all.flatMap((line, index) =>
      [...line.querySelectorAll(":scope > svg[role=img]")].map(
        (mark) => `${index} ${mark.getAttribute("aria-label")}`,
      ),
    ),
  );

// The word at the end of each line whose mark changed.
const wordsOf = (page: Page) =>
  lines(page).evaluateAll((all) =>
    all.flatMap((line, index) =>
      [...line.querySelectorAll<HTMLElement>("[data-word]:not([data-soon])")].map(
        (word) => `${index} ${word.dataset.word}`,
      ),
    ),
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
          ? [id.textContent, text.textContent, kept?.textContent.replaceAll("\u00a0", " ") ?? ""]
          : [event.textContent.replaceAll("\u00a0", " ")]),
        state.querySelector("span")!.textContent,
        state.querySelector("strong")?.textContent ?? "",
      ];
    }),
  );

const states = { Started: "Iniciado", Scheduled: "Programado", Completed: "Completado" };

function expectedRows(loss: Loss, index: number) {
  const { [index]: step, [index - 1]: before } = steps(loss);
  const { saved, pending } = step;
  const main = histories[loss]
    .slice(0, saved)
    .filter(({ type, attempt }) => attempt || !/WorkflowTask|TaskStarted/.test(type))
    .map(({ id, type, activity, result, attempt, failure }) => {
      const text = s.events[(activity ? `${type} ${activity}` : type) as keyof typeof s.events];
      const state = Object.entries(states).find(([suffix]) => type.endsWith(suffix))![1];
      const kept = result
        ? `Resultado: '${result}'`
        : attempt
          ? `Intento ${attempt}. El anterior falló: ${failure}`
          : "";
      return [String(id), text, kept, state, before && id > before.saved ? "Nuevo" : ""];
    });
  if (!pending) return main;
  const [attempt, state] = pending;
  return [...main, [`Sin Event todavía: ${attempt}`, state, ""]];
}

// The charges there are by then, and which of them the step brought.
const chargesAt = (loss: Loss, charged: number, before = charged) =>
  charges[loss]
    .slice(0, charged)
    .map(
      (charge: { id: string; amount: number; key?: string }, index: number) =>
        `${charge.id} ${charge.amount} USD${index < before ? "" : "Nuevo"}${charge.key ? `clave de idempotencia ${charge.key}` : ""}`,
    );

for (const loss of losses)
  test(`tells the recorded story when the network loses "${loss}"`, async ({ page }) => {
    const all = steps(loss);
    expect(s.stories[loss]).toHaveLength(all.length);
    expect(en.lostAnswer.stories[loss]).toHaveLength(all.length);
    const code = loss === "with-key" ? keyed : plain;
    const sends = request[loss === "with-key" ? "keyed" : "plain"];
    const [answer] = answers;
    const { verdict } = s.predictions[loss].answers[0];

    await page.goto(at(loss, 0));
    for (const [index, step] of all.entries()) {
      if (index === 2) {
        // The question takes the place of the button.
        await expect(buttons(page)).toHaveText([...answers, s.previous]);
        await button(page, answer).click();
      }
      // The step, whole, is what a screen reader says. What was predicted is
      // settled where the charge is saved.
      const told = said(s.stories[loss][index], index === 4 ? verdict : undefined);
      const end = index === 5 ? "Resultados: 1 de 3." : "";
      await expect(narration(page)).toHaveText(`Paso ${index} de 5. ${told}${end}`);
      await expect(shows(page, index)).toBeVisible();
      // Every step changes what the Worker does: in a box.
      const status = simulator(page).getByText(step.status, { exact: true });
      await expect(status).toBeVisible();
      await expect(status.and(page.locator("[data-fresh]"))).toHaveCount(index ? 1 : 0);

      // chargeCard, and the lines the key adds. Without the key, they only take room.
      await expect(lines(page).locator("> :nth-child(3)")).toHaveText([
        ...code,
        ...(loss === "with-key" ? [] : added.map((line) => keyed[line])),
      ]);
      const room = lines(page).locator("> :nth-child(3) span[aria-hidden=true]");
      await expect(room).toHaveCount(loss === "with-key" ? 0 : added.length);
      for (const line of await room.all()) await expect(line).toBeHidden();
      const bars = await lines(page).evaluateAll((all) =>
        all.flatMap((line, at) => (line.querySelector('[aria-label="línea cambiada"]') ? [at] : [])),
      );
      expect(bars).toEqual(loss === "with-key" ? added : []);
      await expect(page.locator("[data-active] > :nth-child(3)")).toHaveText(step.line ? [code[sends]] : []);
      if (step.line) await expect(page.locator("[data-active]")).toHaveAttribute("data-active", "new");
      expect(await marksOf(page)).toEqual(step.marks.map((mark) => `${sends} ${mark}`));
      const words = step.marks.filter((mark) => index && !all[index - 1].marks.includes(mark));
      expect(await wordsOf(page)).toEqual(words.map((mark) => `${sends} ${mark.slice(11)}`));

      expect(await rows(page)).toEqual(expectedRows(loss, index));
      await expect(memory(page)).toHaveText(`Recibió: ${step.got ?? "nada todavía"}`);

      // What the payment system registered, as it was recorded.
      if (step.charged) {
        await expect(payments(page).getByRole("listitem")).toHaveText(
          chargesAt(loss, step.charged, all[index - 1].charged),
        );
        await expect(nothing(page)).toHaveCount(0);
      } else {
        await expect(payments(page)).toHaveCount(0);
        await expect(nothing(page)).toBeVisible();
      }
      await expect(total(page)).toHaveText(`Cobrado a la tarjeta: ${85 * step.charged} USD`);

      // The value of chargeCard goes down when it is saved, and nothing comes up.
      const result = histories[loss].find((event) => event.result)!.result;
      await expect(page.locator("[data-kind] > code")).toHaveText(
        index === 4 ? [`'${result}'`] : [],
      );
      if (index === 4) await expect(page.locator("[data-kind]")).toHaveAttribute("data-flight", "save");
      // It leaves from the line that sends the request, with the key or without it.
      await expect(page.locator("[data-stop=source]")).toHaveText([code[sends]]);

      // What was predicted stays in sight until it is known.
      await expect(buttons(page)).toHaveText(index ? [step.press, s.previous] : [step.press]);
      const predicted = index === 2 || index === 3 ? `Predijiste: “${answer}”.` : "";
      await expect(button(page, step.press)).toHaveAccessibleDescription(
        [predicted, step.hint].filter(Boolean).join(" "),
      );
      if (index < all.length - 1) await button(page, step.press).click();
    }
  });

test("shows the chargeCard that ran to record each history", async () => {
  for (const [file, code] of [
    ["activities.ts", plain],
    ["changes/with-key.ts", keyed],
  ] as const)
    expect(readFileSync(`examples/idempotency/${file}`, "utf8")).toContain(`\n${code.join("\n")}\n`);
});

test("the recording has one completed chargeCard, whatever the card has", () => {
  const completed = (loss: Loss) =>
    histories[loss].filter(({ type }) => type === "ActivityTaskCompleted");
  for (const loss of losses) {
    expect(completed(loss)).toHaveLength(1);
    // The second attempt is the one in the history, and the first left only its error.
    expect(histories[loss].filter(({ attempt }) => attempt)).toEqual([
      expect.objectContaining({ type: "ActivityTaskStarted", attempt: 2, failure: "fetch failed" }),
    ]);
  }
  expect(charges["lost-answer"].map(({ id }) => id)).toEqual(["charge-1", "charge-2"]);
  expect(completed("lost-answer")[0].result).toBe("charge-2");
  expect(charges["lost-request"].map(({ id }) => id)).toEqual(["charge-1"]);
  expect(charges["with-key"]).toEqual([{ id: "charge-1", amount: 85, key: "repair-17-charge" }]);
  expect(completed("with-key")[0].result).toBe("charge-1");
});

test("each loss leaves its result, and after the last one comes the explanation", async ({
  page,
}) => {
  await page.goto(practice);
  await expect(moments(page).getByRole("radio", { checked: true })).toHaveAccessibleName(
    /^La respuesta(?!,)/,
  );
  const untried = "Sin probar";
  const all = ["2 cobros", "1 cobro", "1 cobro"];
  for (const [index, loss] of losses.entries()) {
    await expect(page).toHaveURL(index ? new RegExp(`cut=${loss}&step=0$`) : practice);
    for (const [step, { press }] of steps(loss).slice(0, -1).entries()) {
      await expect(results(page).nth(index)).toHaveText(untried);
      if (step === 2) await button(page, answers[0]).click();
      await button(page, press).click();
    }
    await expect(results(page)).toHaveText(all.map((text, at) => (at <= index ? text : untried)));
    if (index < 2) await button(page, steps(loss).at(-1)!.press).click();
  }
  const explanation = simulator(page).getByRole("link", { name: "Leer la explicación" });
  await expect(explanation).toBeFocused();
  await expect(explanation).toHaveAccessibleDescription(
    "El Worker ve siempre el mismo error, así que la Activity se repite; la clave de idempotencia es lo que evita repetir el cobro.",
  );
  await explanation.click();
  await expect(page).toHaveURL(/\/es\/learn\/idempotency\/explanation\/$/);
});

for (const loss of losses)
  test(`each prediction is told what came of it, when the network loses "${loss}"`, async ({
    page,
  }) => {
    const last = narration(page).locator("p").last();
    for (const [index, answer] of answers.entries()) {
      await page.goto(at(loss, 2));
      await expect(question(page)).toBeVisible();
      await button(page, answer).click();
      // Not a word of it until the charge is saved, nor after.
      await expect(last).toHaveText(s.stories[loss][2].why!);
      await button(page, "Dejar pasar los 5 segundos").click();
      await expect(last).toHaveText("Pasaron 5 segundos.");
      await button(page, "Dejar que chargeCard termine").click();
      await expect(last).toHaveText(verdicts[loss][index]);
      await button(page, "Dejar que el Workflow termine").click();
      await expect(narration(page)).not.toContainText("Predijiste");
      await forget(page);
    }
  });

test("before the first step, the code shows where the chosen loss will be", async ({ page }) => {
  await page.goto(practice);
  for (const [index, loss] of losses.entries()) {
    await moments(page).getByRole("radio").nth(index).check();
    const soon = page.getByRole("img", { name: s.preview[loss], exact: true });
    await expect(lines(page).filter({ has: soon }).locator("> :nth-child(3)")).toHaveText([
      "  const response = await fetch(url, {",
    ]);
  }
  await button(page, "Iniciar el cobro").click();
  await expect(page.locator("[data-soon]")).toHaveCount(0);
});

test("says what the marks and the columns mean, and names the file", async ({ page }) => {
  const [columns, legend] = [0, 1].map((place) =>
    page.locator("[data-empty] > p[aria-hidden]").nth(place),
  );
  for (const [loss, extra] of [
    ["lost-answer", []],
    ["with-key", ["línea cambiada"]],
  ] as const) {
    await page.goto(at(loss, 0));
    await expect(legend.locator("> span:visible")).toHaveText([
      "en curso",
      "ejecutado",
      "falló",
      "1 y 2: intentos",
      ...extra,
    ]);
  }
  await expect(columns.locator("span")).toHaveText(["1", "2"]);
  await expect(simulator(page).locator("code", { hasText: /^activities\.ts$/ })).toBeVisible();
  await expect(page.locator("pre")).toHaveAttribute("aria-label", "activities.ts");
});

test("each scenario names the file its code comes from", async ({ page }) => {
  for (const [path, file] of [
    [practice, "activities.ts"],
    ["/es/learn/durable-execution/practice/", "workflows.ts"],
    ["/es/learn/replay-and-determinism/practice/", "workflows.ts"],
  ]) {
    await page.goto(path);
    await expect(simulator(page).locator("pre")).toHaveAttribute("aria-label", file);
    await expect(simulator(page).locator("code", { hasText: new RegExp(`^${file}$`) })).toBeVisible();
  }
});

test("a later attempt stays in sight, and the rest of the internal Events on request", async ({
  page,
}) => {
  await page.goto(at("lost-request", 5));
  // The step comes from the address once the page runs: the rows are read after that.
  await expect(shows(page, 5)).toBeVisible();
  const ids = () => events(page).locator("td:first-child").allTextContents();
  expect(await ids()).toEqual(["1", "5", "6", "7", "11"]);
  await expect(page.getByText("Se muestran 5 de 11 Events. Mostrar todos")).toBeVisible();
  await button(page, s.showAll).click();
  expect(await ids()).toHaveLength(11);
});

test("sets what chargeCard sends and gets in the code font", async ({ page }) => {
  for (const [loss, step, names] of [
    ["with-key", 1, ["repair-17-charge"]],
    ["lost-answer", 2, ["charge-1", "fetch failed"]],
    ["lost-answer", 4, ["chargeCard", "charge-2", "charge-2", "'charge-2'"]],
  ] as const) {
    await page.goto(at(loss, step));
    await expect(narration(page).locator("code")).toHaveText(names);
  }
});

test("a new charge arrives only with a press that goes forward", async ({ page }) => {
  const fresh = page.locator("li[data-new]");
  await page.goto(at("lost-answer", 1));
  await button(page, "Cortar la conexión").click();
  await expect(fresh).toHaveText([/^charge-1/]);
  await back(page).click();
  await expect(fresh).toHaveCount(0);

  await page.goto(at("lost-answer", 3));
  await button(page, "Dejar que chargeCard termine").click();
  await expect(payments(page).getByRole("listitem")).toHaveCount(2);
  await expect(fresh).toHaveText([/^charge-2/]);
  // It arrives as a new row of the history does, and the charge before it stays still.
  await expect(fresh).toHaveCSS("animation-name", /_arrive$/);
  await expect(page.locator("tr[data-new]").first()).toHaveCSS("animation-name", /_arrive$/);
  await expect(payments(page).getByRole("listitem").first()).toHaveCSS("animation-name", "none");

  // With reduced motion, it is simply there.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(at("lost-answer", 3));
  await button(page, "Dejar que chargeCard termine").click();
  await expect(fresh).toHaveText([/^charge-2/]);
  await expect(fresh).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });

  // Losing the request charges nothing.
  await page.goto(at("lost-request", 1));
  await button(page, "Cortar la conexión").click();
  await expect(nothing(page)).toBeVisible();
});

const back = (page: Page) => button(page, s.back);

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
      const presses = losses.length * 6 + losses.length - 1;

      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      let start = await top();
      for (let press = 0; press < presses; press++) {
        await forward.click();
        // On a phone, the name of another loss can take one more line.
        if (width < 840 && page.url().endsWith("step=0")) start = await top();
        expect(Math.abs((await top()) - start), page.url()).toBeLessThanOrEqual(1);
      }
      await expect(page).toHaveURL(/cut=with-key&step=5$/);
    });

test("the payment system sits above the line, apart from the Worker", async ({ page }) => {
  const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(at("lost-answer", 4));
    // Not saved by the service, and not the Worker either.
    await expect(world(page)).toHaveCSS("background-color", "rgb(245, 250, 253)");
    await expect(world(page)).toHaveCSS("border-top-style", "solid");
    const payments = (await world(page).boundingBox())!;
    const table = await box("[data-all]");
    expect(payments.y + payments.height).toBeLessThan(table.y);
    const code = await box("pre");
    if (width === 1440) expect(payments.x + payments.width).toBeLessThan(code.x);
    // On a phone it goes between what the step did and the code.
    else {
      const told = await box("[aria-live=polite]");
      expect(payments.y).toBeGreaterThan(told.y + told.height);
      expect(payments.y + payments.height).toBeLessThan(code.y);
    }
  }
});

test("when the charge is saved, the charges are seen together with what the step did", async ({
  page,
}) => {
  // In either language.
  const charges = [
    page.getByRole("list", { name: /^(Cobros que hizo el sistema de pagos|Charges the payment system made)$/ }),
    page.getByText(/^(Cobrado a la tarjeta|Charged to the card):/),
  ];
  const saved = events(page).filter({ hasText: "ActivityTaskCompleted" });
  const forward = buttons(page).first();
  const seen = async (parts: Locator[], bottom: number) => {
    for (const part of parts) {
      const { y, height } = (await part.boundingBox())!;
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y + height).toBeLessThanOrEqual(bottom);
    }
  };
  // The cut, an answer, the 5 seconds and the end of chargeCard.
  const charge = async (path: string) => {
    await page.goto(path);
    for (let press = 0; press < 5; press++) await forward.click();
    await expect(shows(page, 4)).toBeVisible();
    // The next one answers too.
    await forget(page);
  };

  // Measured where things rest, not while they move.
  await page.emulateMedia({ reducedMotion: "reduce" });
  // On a desktop, where starting leaves the page: the story, the charges and the Event.
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of [practice, practice.replace("es", "en")]) {
    await charge(path);
    await expect(saved).toContainText("charge-2");
    await seen([story(page), ...charges, saved], 800);
  }

  // On a phone, the story and the charges: the code goes before the history.
  for (const [path, width, height] of [
    [practice, 375, 667],
    [practice, 320, 640],
    [practice.replace("es", "en"), 320, 640],
  ] as const) {
    await page.setViewportSize({ width, height });
    await charge(path);
    // What the sticky controls cover.
    const controls = await page.locator("[class*='_controls']").boundingBox();
    await seen([story(page), ...charges], controls!.y);
  }
  // On a small phone, the attempt stays and its error was already said.
  await expect(page.getByRole("row").getByText("Attempt 2.")).toBeVisible();
  await expect(page.getByText("The one before failed:")).toBeHidden();
  await page.setViewportSize({ width: 840, height: 667 });
  await expect(page.getByText("The one before failed:")).toBeVisible();
});

test("a broken URL starts at step 0", async ({ page }) => {
  for (const search of [
    "?cut=reorder&step=2",
    "?cut=with-key&step=6",
    "?crash=lost-answer&step=2",
    "?cut=toString&step=1",
  ]) {
    await page.goto(practice + search);
    await expect(shows(page, 0)).toBeVisible();
    await expect(narration(page)).toHaveText(`Paso 0 de 5. ${said(s.stories["lost-answer"][0])}`);
  }
});

test("the keyboard alone goes through a loss", async ({ page }) => {
  await page.goto(at("with-key", 1));
  await button(page, "Cortar la conexión").focus();
  await page.keyboard.press("Enter");
  await expect(question(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(button(page, "Dejar pasar los 5 segundos")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Dejar que chargeCard termine")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(narration(page)).toContainText("Predijiste ninguno.");
  await back(page).focus();
  await page.keyboard.press("Enter");
  await expect(back(page)).toBeFocused();
});

test("speaks English, and keeps the step when the language changes", async ({ page }) => {
  await page.goto(at("with-key", 4));
  await page.getByRole("link", { name: "EN, English" }).click();
  await expect(page).toHaveURL(/\/en\/learn\/idempotency\/practice\/\?cut=with-key&step=4$/);
  await expect(narration(page)).toHaveText(
    `Step 4 of 5. ${said(en.lostAnswer.stories["with-key"][4])}`,
  );
  await expect(shows(page, 4)).toBeVisible();
  await expect(memory(page)).toHaveText("Got: charge-1");
  await expect(page.getByRole("list", { name: "Charges the payment system made" }).getByRole("listitem")).toHaveText([
    "charge-1 85 USDidempotency key repair-17-charge",
  ]);
  await expect(page.getByText("Attempt 2. The one before failed: fetch failed")).toBeVisible();
  await expect(page.getByText("The charge went through")).toBeVisible();
});

// A number stays with what it counts: a no-break space, as wide as a space.
test("keeps an amount and a wait with their number, in what it says and what it shows", async ({
  page,
}) => {
  const nbsp = "\u00a0";
  await page.goto(at("lost-answer", 0));
  expect(await narration(page).locator("p").last().textContent()).toBe(
    `chargeCard va a cobrarle 85${nbsp}USD al cliente.`,
  );
  await page.goto(at("lost-answer", 2));
  await button(page, answers[1]).click();
  expect(await page.locator("p[id$=-hint]").textContent()).toBe(
    `Predijiste: “1 cobro”.Esta Retry Policy espera 5${nbsp}segundos antes del intento${nbsp}2. El servicio cuenta ese tiempo.`,
  );
  expect(await buttons(page).first().textContent()).toBe(`Dejar pasar los 5${nbsp}segundos`);
  await page.goto(at("lost-answer", 3));
  // The step comes from the address once the page runs: it is read after that.
  await expect(shows(page, 3)).toBeVisible();
  expect(await narration(page).locator("p").last().textContent()).toBe(
    `Pasaron 5${nbsp}segundos.`,
  );
  await page.goto(at("lost-answer", 5));
  await expect(shows(page, 5)).toBeVisible();
  expect(await payments(page).getByRole("listitem").allTextContents()).toEqual([
    `charge-1 85${nbsp}USD`,
    `charge-2 85${nbsp}USD`,
  ]);
  expect(await total(page).textContent()).toBe(`Cobrado a la tarjeta: 170${nbsp}USD`);
  expect(await page.getByRole("table", { name: "Resultados" }).getByRole("cell").first().textContent()).toBe(
    `2${nbsp}cobros`,
  );
});

test.describe(() => {
  test.use({ javaScriptEnabled: false });
  test("without JavaScript the three runs are read in full, and nothing is left to press", async ({
    page,
  }) => {
    const crash = "/es/learn/durable-execution/practice/";
    const change = "/en/learn/replay-and-determinism/practice/";
    for (const [path, stories, first, last, told] of [
      [practice, s.stories, "Falla 1 de 3: la respuesta", "Resultado: 1 cobro", s.noScript],
      [crash, es.simulator.stories, "Caída 1 de 3: durante la espera", "Resultado: remindCustomer: 2 intentos", s.noScript],
      [change, en.change.stories, "Change 1 of 3: remind before waiting", "Result: it ran, with the new step", en.simulator.noScript],
    ] as const) {
      await page.goto(path);
      const root = page.locator("[data-scenario]");
      await expect(root.getByText(told, { exact: true })).toBeVisible();
      for (const role of ["button", "radio", "link"] as const)
        await expect(root.getByRole(role)).toHaveCount(0);
      const transcript = root.locator("details").last();
      await transcript.locator("summary").click();
      const runs = transcript.locator("ol");
      await expect(runs).toHaveCount(3);
      for (const [index, run] of Object.values(stories).entries())
        await expect(runs.nth(index).locator("> li")).toHaveText(run.map((told) => said(told)));
      await expect(transcript.locator("> p").first()).toHaveText(first);
      await expect(transcript.locator("> p").last()).toHaveText(last);
    }
    // What was there before the first step is still drawn.
    await page.goto(practice);
    await expect(nothing(page)).toBeVisible();
    await expect(page.getByText(plain[1].trim())).toBeVisible();
  });
});

for (const [path, width] of [
  [at("lost-answer", 4), 320],
  [at("lost-answer", 4), 1440],
  [`/en/learn/idempotency/practice/?cut=with-key&step=2`, 320],
  [`/en/learn/idempotency/practice/?cut=with-key&step=2`, 1440],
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

test("on a desktop, the name of an Event leaves the rest of its row to what the Event adds", async ({
  page,
}) => {
  const rows = events(page);
  const error = rows.locator("code", { hasText: "fetch failed" });
  for (const path of [at("lost-answer", 5), "/en/learn/idempotency/practice/?cut=lost-answer&step=5"]) {
    // A window with room for all the rows.
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.goto(path);
    await expect(error).toBeVisible();
    // Event 6 takes one line, as Event 5 does.
    const [five, six] = await rows
      .filter({ has: page.getByRole("cell", { name: /^[56]$/ }) })
      .evaluateAll((both) => both.map((row) => row.getBoundingClientRect().height));
    expect(six, path).toBe(five);
    // With less room, the error of the attempt before moves to the next line whole.
    await page.setViewportSize({ width: 1000, height: 1250 });
    expect(await error.evaluate((code) => code.getClientRects().length), path).toBe(1);
  }
});

test("on a phone, a line of chargeCard that does not fit goes on below, beside its marks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  // The second attempt, on the line that sends the request.
  await page.goto(at("with-key", 3));
  // The page is first the one of step 0: its lines are read once it shows the
  // step asked for. The marks are still there.
  await expect.poll(() => marksOf(page)).toEqual(["2 Intento 1: falló", "2 Intento 2: en curso"]);
  const lines = await phoneCode(page);
  // No room for the first line, nor for what the function does with the answer.
  expect(lines.map(({ rows }) => rows.join(""))).toEqual(keyed.slice(1, -3));
  expect(lines.find(({ rows }) => rows[0] === "    headers: { ")?.rows).toEqual([
    "    headers: { ",
    "'Idempotency-Key': ",
    "key },",
  ]);
  // A template goes down whole from where it can, and its values stay whole.
  expect(lines.find(({ rows }) => rows[0] === "  const key = ")?.rows).toEqual([
    "  const key = ",
    "`repair",
    "-${repair}-charge`;",
  ]);
  for (const line of lines.filter(({ rows }) => rows.length > 1)) expect(line.further).toBe(true);
  expect(lines.every(({ marks, inside, behind }) => marks && inside && behind)).toBe(true);
  // The coloured line is still there, behind both its rows.
  await expect(page.locator("[data-active] > :nth-child(3)")).toHaveText([keyed[request.keyed]]);
  expect(lines[request.keyed - 1].rows).toEqual(["  const response = ", "await fetch(url, {"]);
});
