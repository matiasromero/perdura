import type { Page } from "@playwright/test";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import none from "../src/simulator/histories/none.json";
import quote from "../src/simulator/histories/quote.json";
import reminder from "../src/simulator/histories/reminder.json";
import wait from "../src/simulator/histories/wait.json";
import { expect, test } from "./test";

const histories = { none, quote, wait, reminder };
const lesson = "/es/learn/durable-execution/";

const code = [
  "export async function repairWorkflow(id: string) {",
  "  const quote = await createQuote(id);",
  "  await sleep('3 days');",
  "  await remindCustomer(id, quote);",
  "}",
];

// What each step must show. `saved` is how many recorded Events exist by then.
type Step = {
  text: string;
  status: string;
  line?: number;
  saved: number;
  reading?: number;
  pending?: [string, string];
  runs: [number, number];
  memory?: boolean;
  next: string;
};

const s = es.simulator;
const A = "Worker A, ejecutando";
const B = "Worker B, ejecutando";
const replaying = "Worker B, releyendo";
const retrying = "Worker B, reintentando";
const next = s.next;

const ready: Step = {
  text: "ready-none",
  status: "Worker A, esperando",
  saved: 0,
  runs: [0, 0],
  next: s.begin,
};
const runningQuote: Step = {
  text: "running-quote",
  status: A,
  line: 1,
  saved: 5,
  pending: ["createQuote, intento 1", "En curso"],
  runs: [1, 0],
  next,
};
const runningWait: Step = {
  text: "running-wait",
  status: A,
  line: 2,
  saved: 11,
  runs: [1, 0],
  memory: true,
  next,
};
const runningReminder: Step = {
  text: "running-reminder",
  status: A,
  line: 3,
  saved: 16,
  pending: ["remindCustomer, intento 1", "En curso"],
  runs: [1, 1],
  memory: true,
  next,
};
const done = { status: "Terminado", saved: 22, next: s.restart };

const scenarios: Record<keyof typeof histories, Step[]> = {
  none: [
    ready,
    runningQuote,
    runningWait,
    runningReminder,
    { ...done, text: "done-none", runs: [1, 1] },
  ],
  wait: [
    ready,
    runningQuote,
    runningWait,
    { text: "down-wait", status: "Sin Worker", saved: 11, runs: [1, 0], next: s.waitTimer },
    { text: "idle-wait", status: "Sin Worker", saved: 13, runs: [1, 0], next: s.startWorker },
    {
      text: "replay-quote",
      status: replaying,
      line: 1,
      saved: 14,
      reading: 7,
      runs: [1, 0],
      memory: true,
      next,
    },
    {
      text: "replay-wait",
      status: replaying,
      line: 2,
      saved: 14,
      reading: 12,
      runs: [1, 0],
      memory: true,
      next,
    },
    { ...runningReminder, status: B },
    { ...done, text: "done-wait", runs: [1, 1] },
  ],
  quote: [
    ready,
    runningQuote,
    {
      text: "down-quote",
      status: "Sin Worker",
      saved: 5,
      pending: ["createQuote, intento 1", "Sin respuesta"],
      runs: [1, 0],
      next: s.waitTimeout,
    },
    {
      text: "idle-quote",
      status: "Sin Worker",
      saved: 5,
      pending: ["createQuote, intento 2", "Espera un Worker"],
      runs: [1, 0],
      next: s.startWorker,
    },
    {
      text: "retry-quote",
      status: retrying,
      saved: 5,
      pending: ["createQuote, intento 2", "En curso"],
      runs: [2, 0],
      next,
    },
    {
      text: "replay-quote",
      status: replaying,
      line: 1,
      saved: 9,
      reading: 7,
      runs: [2, 0],
      memory: true,
      next,
    },
    { ...runningWait, status: B, runs: [2, 0] },
    { ...runningReminder, status: B, runs: [2, 1] },
    { ...done, text: "done-quote", runs: [2, 1] },
  ],
  reminder: [
    ready,
    runningQuote,
    runningWait,
    runningReminder,
    {
      text: "down-reminder",
      status: "Sin Worker",
      saved: 16,
      pending: ["remindCustomer, intento 1", "Sin respuesta"],
      runs: [1, 1],
      next: s.waitTimeout,
    },
    {
      text: "idle-reminder",
      status: "Sin Worker",
      saved: 16,
      pending: ["remindCustomer, intento 2", "Espera un Worker"],
      runs: [1, 1],
      next: s.startWorker,
    },
    {
      text: "retry-reminder",
      status: retrying,
      saved: 16,
      pending: ["remindCustomer, intento 2", "En curso"],
      runs: [1, 2],
      next,
    },
    ...(
      [
        ["replay-quote", 1, 7],
        ["replay-wait", 2, 12],
        ["replay-reminder", 3, 18],
      ] as const
    ).map(([text, line, reading]) => ({
      text,
      status: replaying,
      line,
      saved: 20,
      reading,
      runs: [1, 2] as [number, number],
      memory: true,
      next,
    })),
    { ...done, text: "done-reminder", runs: [1, 2] },
  ],
};

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const narration = (page: Page) => page.locator("[aria-live=polite]");
const panel = (page: Page) => page.getByRole("group", { name: s.label });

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

function expectedRows(crash: keyof typeof histories, step: Step) {
  const events: { id: number; type: string; activity?: string }[] = histories[crash];
  const saved = events.slice(0, step.saved).map(({ id, type, activity }) => {
    const text = s.events[(activity ? `${type} ${activity}` : type) as keyof typeof s.events];
    const state = Object.entries(label).find(([suffix]) => type.endsWith(suffix))?.[1];
    return [String(id), text, type, id === step.reading ? "Se lee ahora" : state];
  });
  return step.pending ? [...saved, step.pending] : saved;
}

async function expectStep(
  page: Page,
  crash: keyof typeof histories,
  index: number,
  allRows = true,
) {
  const steps = scenarios[crash];
  const step = steps[index];
  await expect(narration(page)).toHaveText(
    s.narration[step.text as keyof typeof s.narration],
  );
  await expect(page.getByText(`Paso ${index} de ${steps.length - 1}`)).toBeVisible();
  await expect(panel(page).getByText(step.status, { exact: true })).toBeVisible();
  await expect(page.locator("[data-active=true]")).toHaveText(step.line ? [code[step.line]] : []);
  await expect(
    page.getByText(`Ejecuciones: createQuote ${step.runs[0]}remindCustomer ${step.runs[1]}`),
  ).toBeVisible();
  await expect(button(page, step.next)).toBeVisible();

  const working = step.status.startsWith("Worker") || step.status === "Terminado";
  await expect(page.getByText(s.empty)).toBeVisible({ visible: !working });
  const memory = page.getByText(step.memory ? "quote = 'quote-17'" : s.memoryEmpty);
  await expect(memory).toBeVisible({ visible: working });

  if (allRows) expect(await rows(page)).toEqual(expectedRows(crash, step));
  await expect(page.locator("tr[data-reading=true] td:first-child")).toHaveText(
    step.reading ? [String(step.reading)] : [],
  );
}

for (const crash of ["none", "quote", "wait", "reminder"] as const) {
  test(`tells the recorded story when the crash is "${crash}"`, async ({ page }) => {
    const steps = scenarios[crash];
    const killAt = steps.findIndex((step) => step.text.startsWith("down")) - 1;

    await page.goto(lesson);
    for (let index = 0; index < steps.length; index++) {
      const name = index <= killAt ? "none" : crash;
      if (index === 1) await button(page, s.showAll).click();
      if (name === crash) await expectStep(page, crash, index);
      await expect(button(page, s.kill)).toHaveAttribute(
        "aria-disabled",
        String(name !== "none" || /^(ready|done)/.test(steps[index].text)),
      );
      if (index === killAt) await button(page, s.kill).click();
      else if (index < steps.length - 1) await button(page, steps[index].next).click();
    }

    await button(page, s.restart).click();
    await expectStep(page, "none", 0);
  });
}

test("the saved section does not move when the Worker dies", async ({ page }) => {
  for (const path of ["/es/", "/en/", lesson]) {
    for (const width of [320, 375, 840, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [crash, step] of [
        ["none", 0],
        ["quote", 1],
        ["wait", 2],
        ["reminder", 3],
      ] as const) {
        const top = () =>
          page.locator("table").evaluate((table) => table.getBoundingClientRect().top + scrollY);
        await page.goto(`${path}?crash=none&step=${step}`);
        const before = await top();
        await page.goto(`${path}?crash=${crash}&step=${step + 1}`);
        // Half a pixel of tolerance: fonts round differently.
        expect(await top(), `${path} ${crash} ${width}px`).toBeCloseTo(before, 0);
      }
    }
  }
});

test("hides internal Events until asked", async ({ page }) => {
  await page.goto("/es/?crash=none&step=4");
  const ids = () => page.locator("tbody td:first-child").allTextContents();
  expect(await ids()).toEqual(["1", "5", "7", "11", "12", "16", "18", "22"]);
  await expect(page.getByText("Se muestran 8 de 22 Events. Mostrar todos")).toBeVisible();

  await button(page, s.showAll).click();
  expect(await ids()).toHaveLength(22);
  await expect(page.getByText("Se muestran 22 de 22 Events.")).toBeVisible();

  await button(page, s.showMain).click();
  expect(await ids()).toHaveLength(8);
});

test.describe("prediction", () => {
  for (const [step, crash, activity, right] of [
    [1, "quote", "createQuote", "Sí"],
    [2, "wait", "createQuote", "No"],
    [3, "reminder", "remindCustomer", "Sí"],
  ] as const) {
    test(`is judged after a crash in "${crash}"`, async ({ page }) => {
      const wrong = right === "Sí" ? "No" : "Sí";
      const question = page.getByRole("group", {
        name: `Cuando arranque otro Worker, ¿${activity} volverá a ejecutarse?`,
      });

      for (const [answer, verdict] of [
        [wrong, s.wrong],
        [right, s.right],
      ]) {
        await page.goto(`${lesson}?crash=none&step=${step}`);
        await button(page, s.kill).click();
        await expect(question.getByRole("button")).toHaveText(["Sí", "No"]);
        await question.getByRole("button", { name: answer }).click();
        await expect(button(page, answer)).toHaveAttribute("aria-pressed", "true");
        await expect(button(page, answer === "Sí" ? "No" : "Sí")).toHaveAttribute(
          "aria-pressed",
          "false",
        );
        await expect(narration(page).locator("strong")).toHaveCount(0);

        await button(page, crash === "wait" ? s.waitTimer : s.waitTimeout).click();
        await expect(question).toHaveCount(0);
        await expect(narration(page).locator("strong")).toHaveCount(0);
        await button(page, s.startWorker).click();
        await expect(narration(page).locator("strong")).toHaveText(verdict);
        await button(page, s.next).click();
        await expect(narration(page).locator("strong")).toHaveCount(0);
      }
    });
  }

  test("can be skipped, and is asked again in the next run", async ({ page }) => {
    await page.goto(`${lesson}?crash=none&step=2`);
    await button(page, s.kill).click();
    await button(page, "No").click();
    await button(page, s.back).click();
    await button(page, s.kill).click();
    await expect(button(page, "No")).toHaveAttribute("aria-pressed", "false");
    await button(page, s.waitTimer).click();
    await button(page, s.startWorker).click();
    await expect(narration(page)).toHaveText(s.narration["replay-quote"]);
  });
});

test("going back undoes the crash only when it passes it", async ({ page }) => {
  await page.goto(`${lesson}?crash=wait&step=4`);
  await button(page, s.back).click();
  await expect(page).toHaveURL(/\?crash=wait&step=3$/);
  await button(page, s.back).click();
  await expect(page).toHaveURL(/\?crash=none&step=2$/);
  await button(page, s.back).click();
  await button(page, s.back).click();
  await expect(page).toHaveURL(/\?crash=none&step=0$/);

  const back = button(page, s.back);
  await expect(back).toHaveAttribute("aria-disabled", "true");
  await back.click({ force: true });
  await expect(narration(page)).toHaveText(s.narration["ready-none"]);
  await button(page, s.begin).click();
  await expect(back).toHaveAttribute("aria-disabled", "false");
});

test("a used kill button does nothing and keeps the focus", async ({ page }) => {
  await page.goto("/es/?crash=none&step=2");
  const kill = button(page, s.kill);
  await kill.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?crash=wait&step=3$/);
  await expect(kill).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?crash=wait&step=3$/);

  // The hidden code leaves the tab order while there is no Worker.
  await expect(page.locator("pre")).not.toHaveAttribute("tabindex");
  await button(page, s.waitTimer).click();
  await button(page, s.startWorker).click();
  await expect(page.locator("pre")).toHaveAttribute("tabindex", "0");
});

test("a shared link can point to a step before the crash", async ({ page }) => {
  await page.goto("/es/?crash=wait&step=1");
  await expect(page.getByText(A)).toBeVisible();
});

test("starts at step 0 with nothing done, and ignores a broken URL", async ({ page }) => {
  const queries = ["", "?crash=nope&step=1", "?crash=toString&step=1", "?crash=none&step=5"];
  for (const path of ["/es/", lesson])
    for (const query of queries) {
      await page.goto(path + query);
      await expectStep(page, "none", 0);
      await expect(page.getByText(s.emptyHistory)).toBeVisible();
      await expect(button(page, s.showAll)).toHaveCount(0);
    }
  await button(page, s.begin).click();
  await expectStep(page, "none", 1, false);
  await expect(page.getByText(s.emptyHistory)).toHaveCount(0);

  await page.goto("/es/?crash=reminder&step=10");
  await expect(page.getByText("Paso 10 de 10")).toBeVisible();
});

test("the home page also restarts from step 0 and stops there", async ({ page }) => {
  await page.goto("/es/?crash=none&step=4");
  await button(page, s.restart).click();
  await expect(page.getByText("Paso 0 de 4")).toBeVisible();
  await button(page, s.kill).click({ force: true });
  await button(page, s.back).click({ force: true });
  await expect(page.getByText("Paso 0 de 4")).toBeVisible();
});

test("puts the controls next to what they explain", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const left = async (selector: string) => (await page.locator(selector).boundingBox())?.x ?? NaN;
  for (const path of ["/es/", lesson]) {
    await page.goto(path);
    expect(await left("[role=group] pre")).toBeGreaterThan(
      (await left("[aria-live=polite]")) + 400,
    );
  }
});

test("an empty process looks empty, and one button stands out", async ({ page }) => {
  const navy = "rgb(4, 41, 92)";
  await page.goto("/es/");
  await expect(button(page, s.begin)).toHaveCSS("background-color", navy);
  await page.goto("/es/?crash=none&step=2");
  const process = page.locator("[data-empty]");
  await expect(process).toHaveCSS("border-left-style", "solid");
  await expect(button(page, s.kill)).toHaveCSS("background-color", navy);
  await expect(button(page, s.next)).not.toHaveCSS("background-color", navy);

  await button(page, s.kill).click();
  await expect(process).toHaveCSS("border-left-style", "dashed");
  await expect(button(page, s.kill)).not.toHaveCSS("background-color", navy);
  await expect(button(page, s.waitTimer)).toHaveCSS("background-color", navy);
});

test("speaks English too", async ({ page }) => {
  await page.goto("/en/?crash=reminder&step=6");
  await expect(narration(page)).toHaveText(en.simulator.narration["retry-reminder"]);
  await expect(page.getByText("Worker B, retrying")).toBeVisible();
  await expect(page.getByText("remindCustomer, attempt 2")).toBeVisible();
  await expect(page.getByText("Step 6 of 10")).toBeVisible();
});

test("sets names of code in the code font", async ({ page }) => {
  await page.goto("/es/?crash=quote&step=4");
  await expect(narration(page).locator("code")).toHaveText(["createQuote"]);
  // Long names wrap between words, never inside one.
  await expect(page.locator("tbody div code").first()).toHaveJSProperty(
    "innerHTML",
    "Workflow<wbr>Execution<wbr>Started",
  );
});

test("gives each state its own icon", async ({ page }) => {
  await page.goto("/es/?crash=wait&step=7");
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
  await page.goto("/es/");
  const transcript = page.getByRole("group").filter({ hasText: s.transcript });
  await transcript.getByText(s.transcript).click();
  await expect(transcript.getByRole("listitem")).toHaveText(
    scenarios.wait.map(({ text }) => s.narration[text as keyof typeof s.narration]),
  );
});
