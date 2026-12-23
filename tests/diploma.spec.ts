import type { Locator, Page } from "@playwright/test";
import { lessons, path } from "../src/content/path";
import { pathEn } from "../src/content/path.en";
import { pathEs } from "../src/content/path.es";
import { alreadyDone, dated, full, rows, signIn } from "./people";
import { expect, fits, hrefs, painted, test } from "./test";

const slugs = lessons.map(({ slug }) => slug);

const field = (page: Page) => page.getByLabel("Tu nombre, como va en el diploma");
const sheet = (page: Page) => page.getByRole("article");
const printButton = (page: Page) => page.getByRole("button", { name: "Imprimir o guardar como PDF" });
const signature = (page: Page) => sheet(page).getByRole("img", { name: "Firma de Worker B" }).locator("path");
const legal =
  "Sin validez legal ni académica: no es un título ni una certificación. Perdura es un proyecto independiente, no está afiliado a Temporal Technologies ni cuenta con su respaldo. Este diploma dice una sola cosa: ";
const legalWhole = `${legal}que esta persona marcó como completadas las 35 lecciones.`;
const help = "Hasta 60 caracteres. Queda guardado solo en este navegador.";

// The name for the diploma, as this browser keeps it.
const kept = (page: Page) => page.evaluate(() => localStorage.getItem("perdura.diploma"));
const keep = (page: Page, value: string) =>
  page.evaluate((value) => localStorage.setItem("perdura.diploma", value), value);

test("with the 35 lessons done, Worker B signs a diploma that says what was completed, when, and what it is not", async ({ page }) => {
  await alreadyDone(page, slugs);
  await page.goto("/es/diploma/");
  await expect(page).toHaveTitle("Tu diploma · Perdura");
  await field(page).fill("Ada Prueba");
  await expect(page.getByRole("status")).toHaveText("Completaste las 35 lecciones. Worker B ya firmó.");
  const spanish = page.getByRole("article", { name: "Diploma: Ada Prueba", exact: true });
  for (const text of [
    "Perdura",
    "Diploma",
    "Perdura deja constancia de que",
    "Ada Prueba",
    "completó la capacitación “Temporal, de cero a producción”: las 35 lecciones de Perdura.",
    legalWhole,
  ])
    await expect(spanish.getByText(text, { exact: true }), text).toBeVisible();
  // What it is not is seen first: in bold, and white.
  const standing = spanish.getByText("Sin validez legal ni académica", { exact: true });
  await expect(standing).toHaveCSS("font-weight", "600");
  await expect(standing).toHaveCSS("color", "rgb(241, 248, 253)");
  // The last lesson was completed on that day.
  await expect(spanish.getByRole("definition")).toHaveText(
    ["4 de marzo de 2026", "Completado: 35 de 35 lecciones", "Worker B Siguió desde el último paso guardado"],
    { useInnerText: true },
  );
  await expect(signature(page)).toBeVisible();
  // The line has a segment for each lesson, all filled, and a screen reader
  // gets it in words.
  await expect(spanish.locator("[aria-hidden] i[data-done]")).toHaveCount(35);
  await expect(spanish.getByText(/^7 niveles: Orientarse, .* y Diseñar\.$/)).toBeAttached();
  // Under each piece of it, the number and the name of its level.
  const under = spanish.getByText(/^\d \p{Lu}/u);
  await expect(under).toHaveText(path.map(({ id, number }) => `${number} ${pathEs.levels[id].name}`));
  const starts = (parts: Locator) => parts.evaluateAll((all) => all.map((part) => Math.round(part.getBoundingClientRect().x)));
  expect(await starts(under)).toEqual(await starts(spanish.locator("[aria-hidden]:has(i) > span")));
  // It never says it certifies, but to say that it does not.
  expect((await spanish.innerText()).match(/certific|aprob/gi)).toEqual(["certific"]);
  // Nothing left to do.
  await expect(page.getByRole("region", { name: "Lo que te falta" })).toHaveCount(0);

  await page.goto("/en/diploma/");
  await expect(page).toHaveTitle("Your diploma · Perdura");
  const english = page.getByRole("article", { name: "Diploma: Ada Prueba", exact: true });
  for (const text of [
    "Perdura records that",
    "completed the training “Temporal, from zero to production”: all 35 lessons of Perdura.",
    "No legal or academic standing: it is not a degree or a certification. Perdura is an independent project, not affiliated with or endorsed by Temporal Technologies. This diploma says one thing: that this person marked all 35 lessons as completed.",
  ])
    await expect(english.getByText(text, { exact: true }), text).toBeVisible();
  await expect(english.getByRole("definition")).toHaveText(
    ["March 4, 2026", "Completed: 35 of 35 lessons", "Worker B Picked up from the last saved step"],
    { useInnerText: true },
  );
  expect((await english.innerText()).match(/certif|passed/gi)).toEqual(["certif"]);
});

// The drawing of three names, one for each tail it can have. A change of a
// single number would change the signature of every diploma already printed.
const signatures = {
  "Ada Prueba":
    "M9.0 25.5C8.7 29.2 4.9 44.0 7.3 45.1C9.7 46.2 19.0 31.4 21.8 31.3C24.5 31.2 18.2 46.6 21.8 44.5C25.4 42.3 37.7 20.8 40.9 19.9C44.1 19.1 36.6 37.9 38.5 40.0C40.3 42.2 47.9 30.8 50.6 31.3C53.4 31.7 50.3 43.0 52.9 42.6C55.6 42.2 61.3 29.6 64.4 29.0C67.5 28.4 66.4 39.1 69.4 39.3C72.4 39.5 77.3 30.2 80.3 29.9C83.3 29.7 82.7 37.9 85.2 38.1C87.7 38.3 90.6 30.3 93.3 31.0C96.0 31.6 95.7 42.4 99.4 41.6C103.0 40.8 109.4 27.2 112.5 26.6C115.6 26.1 112.6 40.8 115.7 38.8C118.8 36.9 127.9 18.5 128.9 16.3C129.9 14.0 119.9 24.4 120.8 27.0C121.8 29.7 134.0 27.5 133.7 30.2C133.5 32.9 118.7 40.1 119.7 41.2C120.7 42.2 131.7 36.9 139.0 35.8C146.4 34.7 157.2 32.1 158.3 35.2C159.3 38.2 170.5 48.1 144.4 51.8C118.2 55.4 44.0 53.9 20.5 54.4",
  Zoë: "M6.4 25.7C7.0 29.5 7.3 44.8 9.6 45.6C12.0 46.3 16.3 29.9 18.7 29.6C21.2 29.3 18.7 46.8 22.6 43.9C26.5 41.0 36.6 14.7 39.3 14.2C41.9 13.6 33.7 37.2 36.5 40.9C39.3 44.6 48.2 33.5 54.0 33.5C59.7 33.5 60.6 40.9 66.6 40.7C72.6 40.6 80.0 32.6 85.7 32.7C91.4 32.8 92.5 46.2 96.6 41.4C100.7 36.5 106.2 11.1 107.2 7.4C108.2 3.8 100.0 18.6 101.9 22.2C103.7 25.8 117.1 22.7 116.9 26.2C116.7 29.7 99.5 38.0 100.7 40.4C102.0 42.9 115.2 37.4 123.5 39.2C131.9 41.0 138.9 49.4 144.9 49.9C150.8 50.5 151.6 46.2 154.8 42.2C158.0 38.3 160.4 31.6 161.8 29.2",
  "Grace Hopper":
    "M8.3 26.6C8.4 30.0 6.3 44.3 8.6 44.3C10.8 44.3 17.4 26.7 20.3 26.7C23.1 26.6 20.0 46.9 23.4 44.0C26.9 41.0 34.9 12.1 38.5 11.2C42.0 10.4 40.2 35.5 42.1 39.4C43.9 43.3 46.4 31.4 48.3 31.8C50.1 32.1 49.4 41.2 51.8 41.4C54.1 41.6 58.4 33.4 60.5 32.8C62.7 32.2 61.5 37.8 63.2 38.1C64.8 38.5 67.5 33.8 69.2 34.6C70.9 35.5 69.7 43.0 72.0 42.7C74.3 42.5 79.2 34.0 81.5 33.2C83.7 32.3 81.9 38.6 83.7 38.4C85.6 38.3 89.2 32.1 91.1 32.3C93.0 32.5 91.9 39.2 93.7 39.6C95.6 39.9 98.9 34.3 100.9 34.1C103.0 33.8 100.8 42.1 104.5 38.2C108.2 34.4 119.2 16.8 120.2 13.8C121.3 10.9 109.2 19.6 109.9 22.8C110.6 26.0 124.5 26.7 124.0 30.5C123.5 34.4 106.5 42.1 107.4 43.0C108.3 43.9 117.6 37.5 128.7 35.4C139.7 33.3 161.8 34.3 165.5 31.9C169.3 29.5 172.5 22.8 148.3 22.8C124.0 22.9 61.8 26.6 37.7 32.3C13.5 38.0 3.6 48.4 21.2 52.7C38.7 57.0 109.4 54.5 130.0 54.9",
};

test("a name always gives the same signature, however it is written", async ({ page }) => {
  await alreadyDone(page, slugs);
  await page.goto("/es/diploma/");
  // The page says so before there is any.
  const drawn =
    "La firma de Worker B se dibuja a partir de tu nombre: el mismo nombre da siempre la misma, y si lo cambiás, cambia.";
  await expect(page.getByText(drawn, { exact: true })).toBeVisible();
  // Apart from the help of the field, which says something else.
  const [above, below] = await Promise.all(
    [help, drawn].map((text) => page.getByText(text, { exact: true }).boundingBox()),
  );
  expect(below!.y - (above!.y + above!.height)).toBe(6);
  for (const [name, line] of Object.entries(signatures)) {
    await field(page).fill(name);
    await expect(signature(page), name).toHaveAttribute("d", line);
  }
  // In capitals, with spaces left over, and with an accent apart from its letter.
  for (const [written, name] of [
    ["ADA PRUEBA", "Ada Prueba"],
    ["Zoe\u0308", "Zoë"],
    ["  ada   prueba ", "Ada Prueba"],
  ] as const) {
    await field(page).fill(written);
    await expect(signature(page), written).toHaveAttribute("d", signatures[name]);
  }
  // On the sheet, the name goes without the spaces left over.
  await expect(sheet(page)).toHaveAccessibleName("Diploma: ada prueba");
});

test("with one lesson left, the sheet says so, unsigned, and the page leads to it", async ({ page }) => {
  // One that is not the last of the path.
  await alreadyDone(page, slugs.filter((slug) => slug !== "saga"));
  await page.goto("/es/diploma/");
  await field(page).fill("Ada Prueba");
  await expect(page.getByRole("status")).toHaveText("Te falta 1 lección. Cuando estén las 35, Worker B firma.");
  const diploma = page.getByRole("article", { name: "Diploma: Ada Prueba", exact: true });
  for (const text of [
    "Diploma · sin firmar",
    "va por 34 de las 35 lecciones de la capacitación “Temporal, de cero a producción”.",
    // Not that this person marked all of them.
    `${legal}cuántas lecciones marcó esta persona como completadas.`,
  ])
    await expect(diploma.getByText(text, { exact: true }), text).toBeVisible();
  await expect(diploma.getByRole("definition")).toHaveText([
    "Todavía no",
    "En curso: 34 de 35 lecciones",
    "Worker B firma cuando estén las 35",
  ]);
  await expect(signature(page)).toHaveCount(0);
  await expect(printButton(page)).toHaveCount(0);
  // The segment of that lesson, and no other, is empty.
  expect(
    await diploma.locator("i").evaluateAll((all) => all.flatMap((one, index) => (one.matches("[data-done]") ? [] : [index]))),
  ).toEqual([slugs.indexOf("saga")]);

  const { title } = pathEs.lessons.saga;
  await expect(page.getByRole("link", { name: `Continuar: ${title}`, exact: true })).toHaveAttribute("href", "/es/learn/saga/");
  const left = page.getByRole("region", { name: "Lo que te falta" });
  await expect(left.getByRole("heading", { level: 3 })).toHaveText("2 · Resistir");
  await expect(left.getByRole("listitem")).toHaveText(`2.6${title}`);
  await expect(left.getByRole("link", { name: title })).toHaveAttribute("href", "/es/learn/saga/");
  // Easy to press.
  expect((await left.getByRole("link").boundingBox())!.height).toBeGreaterThanOrEqual(24);
});

test("with nothing done yet, the diploma starts the path and lists it all, by level", async ({ page }) => {
  await page.goto("/es/diploma/");
  await expect(page.getByRole("status")).toHaveText(
    "Te faltan 35 lecciones. Se completan en cualquier orden: cuando estén las 35, Worker B firma.",
  );
  const begin = `Empezar: ${pathEs.lessons[slugs[0]].title}`;
  await expect(page.getByRole("link", { name: begin, exact: true })).toHaveAttribute("href", `/es/learn/${slugs[0]}/`);
  // Without a name, the place where it goes.
  await expect(sheet(page)).toHaveAccessibleName("Diploma");
  await expect(sheet(page).getByRole("definition").nth(1)).toHaveText("En curso: 0 de 35 lecciones");
  const left = page.getByRole("region", { name: "Lo que te falta" });
  await expect(left.getByRole("heading", { level: 3 })).toHaveText(
    path.map(({ id, number }) => `${number} · ${pathEs.levels[id].name}`),
  );
  await expect(left.getByRole("listitem")).toHaveText(
    lessons.map(({ number, slug }) => `${number}${pathEs.lessons[slug].title}`),
  );
  expect(await hrefs(left)).toEqual(slugs.map((slug) => `/es/learn/${slug}/`));
  await page.goto("/en/diploma/");
  await expect(page.getByRole("link", { name: `Start: ${pathEn.lessons[slugs[0]].title}`, exact: true })).toBeVisible();
  await expect(sheet(page)).toContainText("This diploma says one thing: how many lessons this person marked as completed.");
});

test("with every lesson done, no page says that a diploma without a name is signed", async ({ page }) => {
  // The account page asks the server first, and the first answer of all takes longer.
  await page.request.get("/api/progress");
  await alreadyDone(page, slugs);
  for (const [lang, offer, unsigned] of [
    ["es", "Ya podés tener tu diploma, con tu nombre y la firma de Worker\u00a0B.", "Diploma · sin firmar"],
    ["en", "You can now have your diploma, with your name and the signature of Worker\u00a0B.", "Diploma · unsigned"],
  ]) {
    await page.goto(`/${lang}/diploma/`);
    await expect(sheet(page).getByText(unsigned, { exact: true })).toBeVisible();
    // The same words hold once it has a name.
    for (const from of [`learn/${slugs.at(-1)}/recap/`, "account/"]) {
      await page.goto(`/${lang}/${from}`);
      await expect(page.getByRole("main").getByText(offer), from).toBeVisible();
    }
  }
});

test("without a name nobody signs, and the button to print asks for it", async ({ page }) => {
  await alreadyDone(page, slugs);
  await page.addInitScript(() => {
    // A browser offers the title as the name of the file.
    window.print = () => document.documentElement.setAttribute("data-printed", document.title);
  });
  const printed = page.locator("html[data-printed]");
  await page.goto("/es/diploma/");
  const status = page.getByRole("status");
  await expect(status).toHaveText("Completaste las 35 lecciones. Escribí tu nombre y Worker B firma.");
  const unsigned = async () => {
    await expect(sheet(page)).toHaveAccessibleName("Diploma");
    await expect(sheet(page).getByText("Diploma · sin firmar", { exact: true })).toBeVisible();
    // Where the name goes, a line to fill in.
    await expect(sheet(page).locator("p[aria-hidden]")).toHaveCSS("border-bottom-style", "dashed");
    await expect(sheet(page).getByRole("definition").nth(2)).toHaveText("Worker B firma cuando esté tu nombre");
    await expect(signature(page)).toHaveCount(0);
    await expect(printButton(page)).toHaveAttribute("aria-disabled", "true");
    await expect(printButton(page)).toHaveAccessibleDescription("Falta tu nombre.");
  };
  await unsigned();
  await printButton(page).press("Enter");
  await expect(field(page)).toBeFocused();
  await expect(printed).toHaveCount(0);
  // Spaces are not a name.
  await page.keyboard.type("  ");
  await unsigned();

  await field(page).fill("Ada Prueba");
  await expect(status).toHaveText("Completaste las 35 lecciones. Worker B ya firmó.");
  await expect(signature(page)).toBeVisible();
  await expect(printButton(page)).toHaveAccessibleDescription(
    "Va en una hoja A4 horizontal; en papel Carta queda una franja blanca abajo. Si sale vertical o sin el azul, elegí “Horizontal” y activá “Gráficos de fondo” en el diálogo de impresión.",
  );
  await printButton(page).click();
  await expect(printed).toHaveAttribute("data-printed", "Tu diploma · Perdura");

  // Taken out, it stays out.
  await field(page).fill("");
  await unsigned();
  await page.reload();
  await unsigned();
});

test("the name stays in this browser: no request, address or title carries it", async ({ page, baseURL }) => {
  const person = await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: dated(slugs) } });
  const sent: string[] = [];
  page.on("request", (request) =>
    sent.push(decodeURIComponent(request.url()), request.postData() ?? "", JSON.stringify(request.headers())),
  );
  await page.goto("/es/diploma/");
  // The account's name is already there.
  await expect(field(page)).toHaveValue(person.name);
  // Checking the spelling, some browsers send what is written.
  await expect(field(page)).toHaveAttribute("spellcheck", "false");
  await field(page).fill("Grace Prueba");
  await field(page).press("Enter");
  await expect(sheet(page)).toHaveAccessibleName("Diploma: Grace Prueba");
  // Now, not after a while: a title that had the name for a moment is in the history.
  expect(await page.title()).toBe("Tu diploma · Perdura");
  expect(await kept(page)).toBe('{"name":"Grace Prueba"}');
  await page.reload();
  await expect(field(page)).toHaveValue("Grace Prueba");
  // In the other language too, coming by its link, and on the way to the account.
  await page.getByRole("link", { name: "EN, English" }).click();
  await expect(page).toHaveURL(/\/en\/diploma\/$/);
  await expect(sheet(page)).toHaveAccessibleName("Diploma: Grace Prueba");
  await expect(page).toHaveTitle("Your diploma · Perdura");
  await page.goto("/es/account/");
  await expect(page.getByText(person.email, { exact: true })).toBeVisible();

  expect(sent.filter((text) => text.includes("/api/progress")).length).toBeGreaterThan(0);
  expect(sent.filter((text) => text.includes("Grace"))).toEqual([]);
  expect(JSON.stringify(await page.context().cookies())).not.toContain("Grace");
  expect((await rows(page.request, person.id)).user).toMatchObject({ name: person.name });
});

test("the diploma has the name of the account until the reader writes another", async ({ page, baseURL }) => {
  const { name } = await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: dated(slugs) } });
  await page.goto("/es/diploma/");
  await expect(field(page)).toHaveValue(name);
  await expect(field(page)).toHaveAccessibleDescription(
    "Viene de tu cuenta de Google. Si lo cambiás acá, el cambio queda solo en este navegador.",
  );
  await expect(sheet(page)).toHaveAccessibleName(`Diploma: ${name}`);
  await expect(signature(page)).toBeVisible();
  // Nothing is kept until something is written.
  expect(await kept(page)).toBeNull();
  await field(page).fill("Grace Prueba");
  await expect(field(page)).toHaveAccessibleDescription(help);
  // Taken out, it is not the account's again.
  await field(page).fill("");
  await expect(field(page)).toHaveAccessibleDescription(help);
});

test("a name has 60 letters at most, each of them whole", async ({ page }) => {
  await page.goto("/es/diploma/");
  await field(page).fill("ñ".repeat(61));
  await expect(field(page)).toHaveValue("ñ".repeat(60));
  // A longer one, kept some other way.
  const name = `${"ñ".repeat(59)}🎉`;
  await keep(page, JSON.stringify({ name: `${name}🎉` }));
  await page.reload();
  await expect(field(page)).toHaveValue(name);
  await expect(sheet(page)).toHaveAccessibleName(`Diploma: ${name}`);
});

test("anything else in the place of the name counts as none, and a browser that keeps nothing still signs", async ({ page }) => {
  await alreadyDone(page, slugs);
  await page.goto("/es/diploma/");
  for (const other of ["not JSON", "7", "null", '{"name":7}']) {
    await keep(page, other);
    await page.reload();
    await expect(sheet(page), other).toHaveAccessibleName("Diploma");
    await expect(field(page), other).toHaveValue("");
  }
  await keep(page, '{"name":"Ada Prueba"}');
  await page.addInitScript(() => {
    const { setItem } = Storage.prototype;
    Storage.prototype.setItem = function (key, value) {
      if (value.includes("Grace")) throw new Error("QuotaExceededError");
      setItem.call(this, key, value);
    };
  });
  await page.reload();
  await expect(field(page)).toHaveValue("Ada Prueba");
  await field(page).fill("Grace Prueba");
  await expect(field(page)).toHaveValue("Grace Prueba");
  await expect(field(page)).toHaveAccessibleDescription("Este navegador no lo pudo guardar: se pierde al cerrar la página.");
  await expect(sheet(page)).toHaveAccessibleName("Diploma: Grace Prueba");
  await expect(signature(page)).toBeVisible();
  // One that it does keep takes the place of the one it refused.
  await field(page).fill("Zoë");
  await expect(field(page)).toHaveAccessibleDescription(help);
  await expect(sheet(page)).toHaveAccessibleName("Diploma: Zoë");
});

test("a diploma left open follows the name written in another tab, and signing out there takes it away", async ({ page, context, baseURL }) => {
  const person = await signIn(page, baseURL!);
  await page.goto("/es/diploma/");
  // Written while the account's name arrives, one would go after the other.
  await expect(field(page)).toHaveValue(person.name);
  await field(page).fill("Grace Prueba");
  const other = await context.newPage();
  await other.goto("/es/diploma/");
  await expect(field(other)).toHaveValue("Grace Prueba");
  await field(other).fill("Zoë");
  await expect(sheet(page)).toHaveAccessibleName("Diploma: Zoë");
  // Nor does one stay that this browser could not keep.
  await full(page);
  await field(page).fill("Ada Prueba");
  await expect(sheet(page)).toHaveAccessibleName("Diploma: Ada Prueba");
  await other.goto("/es/account/");
  await other.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(other.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
  expect(await kept(other)).toBeNull();
  await expect(field(page)).toHaveValue("");
  await expect(sheet(page)).toHaveAccessibleName("Diploma");
});

test("going back to a diploma after signing out shows nothing of who was there", async ({ page, baseURL }) => {
  await signIn(page, baseURL!);
  await page.request.post("/api/progress", { data: { lessons: dated(slugs) } });
  await page.goto("/es/diploma/");
  await field(page).fill("Grace Prueba");
  await expect(signature(page)).toBeVisible();
  // What a browser that kept the page as it was does when it shows it again.
  // Meanwhile, the account page signed out, and no event told this one.
  await page.request.post("/api/auth/sign-out", { data: {}, headers: { origin: baseURL! } });
  await page.evaluate(() => {
    localStorage.clear();
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  await expect(field(page)).toHaveValue("");
  await expect(sheet(page)).toHaveAccessibleName("Diploma");
  await expect(sheet(page).getByRole("definition").nth(1)).toHaveText("En curso: 0 de 35 lecciones");
  await expect(page.getByRole("banner").getByRole("link", { name: "Entrar" })).toBeVisible();
});

test("a name written before signing in stays, and nobody finds the one of whoever was there before", async ({ page, baseURL }) => {
  await page.goto("/es/diploma/");
  await field(page).fill("Grace Prueba");
  await signIn(page, baseURL!);
  await page.reload();
  await expect(page.getByRole("banner").getByRole("link", { name: "Cuenta" })).toBeVisible();
  await expect(field(page)).toHaveValue("Grace Prueba");

  // Somebody else signs in, in the same browser.
  const next = await signIn(page, baseURL!);
  await page.reload();
  await expect(field(page)).toHaveValue(next.name);
  expect(await kept(page)).toBeNull();

  // The session ends by itself, as its cookie does when its days are over.
  await field(page).fill("Grace Prueba");
  await page.context().clearCookies();
  await page.reload();
  await expect(page.getByText(/^Tu sesión venció\./)).toBeVisible();
  await expect(field(page)).toHaveCount(0);
  expect(await kept(page)).toBeNull();
});

test("the diploma waits for the name of the account, unless the server cannot say it", async ({ page }) => {
  await page.addInitScript(
    (progress) => localStorage.setItem("perdura.progress", progress),
    JSON.stringify({ owner: "someone", done: { [slugs[0]]: "2026-01-02T03:04:05.000Z" }, pending: [] }),
  );
  let answer!: () => void;
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/progress", async (route) => {
    await held;
    await route.fulfill({ status: 503, json: { error: "unavailable" } });
  });
  await page.goto("/es/diploma/");
  await expect(page.getByRole("status")).toHaveText("Buscando tu progreso…");
  await expect(sheet(page)).toHaveCount(0);
  // The foot of the page waits out of sight: it does not jump when it comes.
  await expect(page.getByRole("contentinfo")).not.toBeInViewport();
  answer();
  await expect(sheet(page).getByRole("definition").nth(1)).toHaveText("En curso: 1 de 35 lecciones");
  await expect(field(page)).toHaveAccessibleDescription(help);
});

// The longest a name can be, in words and in one, and other alphabets.
const names = [
  "María Constanza Guadalupe Fernández de la Torre y Montenegro",
  "W".repeat(60),
  "山田太郎".repeat(15),
  "محمد عبد الله ".repeat(4).trim(),
  "👩‍💻🎉".repeat(8),
];

test("on paper there is only the sheet, whole, from corner to corner and on one page", async ({ page }) => {
  await alreadyDone(page, slugs);
  // The size of an A4 on its side.
  await page.setViewportSize({ width: 1123, height: 794 });
  await page.goto("/es/diploma/");
  await field(page).fill(names[0]);
  await page.emulateMedia({ media: "print" });
  const { x, y, width, height } = (await sheet(page).boundingBox())!;
  expect([x, y, width]).toEqual([0, 0, 1123]);
  // A hair shorter than the paper: as tall as it, there are two pages.
  expect(height).toBeGreaterThan(790);
  expect(height).toBeLessThan(793);
  for (const other of [page.getByRole("banner"), page.getByRole("contentinfo"), page.getByRole("heading", { level: 1 }), field(page), printButton(page)])
    await expect(other).toBeHidden();
  await expect(sheet(page)).toHaveCSS("print-color-adjust", "exact");
  // No blue behind the white part: a PDF shows it as a line at the right edge.
  await expect(sheet(page)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  expect(await painted(sheet(page), [{ x: 1122, y: 4 }, { x: 1122, y: 700 }])).toEqual([
    "rgb(255, 255, 255)",
    "rgb(4, 41, 92)",
  ]);
  // The hair left under it is blue too.
  await expect(page.getByRole("main")).toHaveCSS("box-shadow", /^rgb\(4, 41, 92\)/);
  // In its order, and nothing out of the sheet: the end of it is what it is not.
  let from = 0;
  for (const text of [names[0], /^completó la capacitación/, "Lo que quedó guardado", "Completado: 35 de 35 lecciones", legalWhole]) {
    const box = (await sheet(page).getByText(text, { exact: true }).boundingBox())!;
    expect(box.y, `${text}`).toBeGreaterThanOrEqual(from);
    from = box.y + box.height;
    expect(box.x + box.width, `${text}`).toBeLessThan(1123);
  }
  expect(from).toBeLessThan(height);

  // On its own paper, on others, and with lessons left.
  const pages = async (options: Parameters<Page["pdf"]>[0]) => {
    const pdf = (await page.pdf(options)).toString("latin1");
    return [pdf.match(/\/Type\s*\/Page\b/g)!.length, ...pdf.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/)!.slice(1).map((side) => Math.round(Number(side)))];
  };
  expect(await pages({ preferCSSPageSize: true })).toEqual([1, 842, 595]);
  expect((await pages({ format: "A4" }))[0]).toBe(1);
  expect((await pages({ format: "Letter" }))[0]).toBe(1);
  await page.evaluate(() => localStorage.setItem("perdura.progress", JSON.stringify({ owner: null, done: {}, pending: [] })));
  await page.reload();
  await expect(sheet(page).getByText("Todavía no", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Lo que te falta" })).toBeHidden();
  expect(await pages({ preferCSSPageSize: true })).toEqual([1, 842, 595]);
});

test("the page of the sheet has no name, for WebKit knows no page with one, and it goes away with the sheet", async ({ page }) => {
  await alreadyDone(page, slugs);
  await page.goto("/es/diploma/");
  await expect(sheet(page)).toBeVisible();
  const pages = () =>
    page.evaluate(() =>
      [...document.styleSheets].flatMap(({ cssRules }) =>
        [...cssRules].filter((rule) => rule instanceof CSSPageRule).map(({ cssText }) => cssText),
      ),
    );
  expect(await pages()).toEqual(["@page { size: a4 landscape; margin: 0px; }"]);
  // By a link, the browser keeps the stylesheets of the page it leaves.
  await page.getByRole("banner").getByRole("link", { name: "Camino", exact: true }).click();
  await expect(page).toHaveURL(/\/es\/path\/$/);
  await expect(sheet(page)).toHaveCount(0);
  expect(await pages()).toEqual([]);
});

test("the name of every level is on one line under its lessons, on a screen and on paper", async ({ page }) => {
  for (const [lang, { levels }] of [
    ["es", pathEs],
    ["en", pathEn],
  ] as const) {
    await page.goto(`/${lang}/diploma/`);
    for (const [media, width] of [
      ["screen", 1200],
      ["screen", 1440],
      ["print", 1123],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ media });
      for (const { name } of Object.values(levels)) {
        const written = sheet(page).getByText(name, { exact: true });
        await expect(written).toBeVisible();
        expect(await written.evaluate((element) => element.getClientRects().length), `${name}, ${media} ${width}px`).toBe(1);
      }
    }
  }
});

test("with more space between its letters and lines, the sheet grows and hides nothing", async ({ page }) => {
  await alreadyDone(page, slugs);
  await page.goto("/es/diploma/");
  await field(page).fill(names[0]);
  // What WCAG 1.4.12 asks to stand.
  await page.addStyleTag({
    content:
      "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important } p { margin-bottom: 2em !important }",
  });
  const [what, below, last, all] = await Promise.all(
    [
      sheet(page).getByText(/^completó la capacitación/),
      sheet(page).getByText("Lo que quedó guardado"),
      sheet(page).getByText(legalWhole),
      sheet(page),
    ].map((part) => part.boundingBox()),
  );
  expect(what!.y + what!.height).toBeLessThan(below!.y);
  expect(last!.y + last!.height).toBeLessThan(all!.y + all!.height);
});

test("the diploma goes in the same column as the other pages of text", async ({ page }) => {
  const left = async (to: string) => {
    await page.goto(to);
    return (await page.getByRole("heading", { level: 1 }).boundingBox())!.x;
  };
  for (const width of [768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await left("/es/diploma/"), `${width}px`).toBe(await left("/es/privacy/"));
  }
});

test("a long name fits at any width, in words, in one or in another alphabet", async ({ page }) => {
  await alreadyDone(page, slugs);
  await page.goto("/es/diploma/");
  for (const name of names) {
    await field(page).fill(name);
    const written = sheet(page).getByText(name, { exact: true });
    for (const width of [320, 375, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const at = `${name} at ${width}px`;
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), at).toBeLessThanOrEqual(0);
      expect(await written.evaluate((element) => element.scrollWidth - element.clientWidth), at).toBeLessThanOrEqual(0);
      // What it says of the name is under it, and over what was saved.
      const [above, what, below] = await Promise.all(
        [written, sheet(page).getByText(/^completó la capacitación/), sheet(page).getByText("Lo que quedó guardado")].map((part) => part.boundingBox()),
      );
      expect(above!.y + above!.height, at).toBeLessThan(what!.y);
      expect(what!.y + what!.height, at).toBeLessThan(below!.y);
    }
  }
});

test("a name is as large as its line lets it be, in small letters, in capitals and in Japanese", async ({ page }) => {
  await page.goto("/es/diploma/");
  for (const name of ["María José Fernández", "MARÍA JOSÉ FERNÁNDEZ", "山田太郎山田太郎山田太郎"]) {
    await field(page).fill(name);
    // How much of the line its letters take: on two, about half of each.
    const taken = await sheet(page)
      .getByText(name, { exact: true })
      .evaluate((element) => {
        const letters = document.createRange();
        letters.selectNodeContents(element);
        return letters.getBoundingClientRect().width / element.getBoundingClientRect().width;
      });
    expect(taken, name).toBeGreaterThan(0.75);
    expect(taken, name).toBeLessThanOrEqual(1);
  }
});

test("with the text twice as large, on the narrowest screen, the sheet cuts nothing", async ({ page }) => {
  await alreadyDone(page, slugs);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/es/diploma/");
  await field(page).fill("Ada Prueba");
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  // The sheet hides what does not fit in it, so the page would be no wider.
  expect(await sheet(page).evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
});

test("with forced colours, the signature and the line of what was saved are still seen", async ({ page }) => {
  await alreadyDone(page, slugs.slice(0, 1));
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/es/diploma/");
  const segments = sheet(page).locator("i");
  const line = sheet(page).locator("[aria-hidden]:has(i)");
  const { x, y } = (await line.boundingBox())!;
  const middles = await segments.evaluateAll((all) =>
    all.slice(0, 2).map((segment) => {
      const box = segment.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }),
  );
  const [filled, empty] = await painted(line, middles.map((point) => ({ x: point.x - x, y: point.y - y })));
  expect(filled).not.toBe(empty);

  await page.evaluate(
    (progress) => localStorage.setItem("perdura.progress", progress),
    JSON.stringify({ owner: null, done: Object.fromEntries(dated(slugs).map(({ id, completedAt }) => [id, completedAt])), pending: [] }),
  );
  await page.reload();
  await field(page).fill("Ada Prueba");
  const drawing = sheet(page).getByRole("img", { name: "Firma de Worker B" });
  const corner = (await drawing.boundingBox())!;
  // On the line, at its first point, and above it, where there is nothing.
  const start = await signature(page).evaluate((line) => {
    const { x, y } = (line as SVGPathElement).getPointAtLength(0).matrixTransform((line as SVGPathElement).getScreenCTM()!);
    return { x, y };
  });
  const at = { x: start.x - corner.x, y: start.y - corner.y };
  const [ink, blank] = await painted(drawing, [at, { x: at.x, y: 2 }]);
  expect(ink).not.toBe(blank);
});

for (const [lang, ready] of [
  ["es", "Lo que quedó guardado"],
  ["en", "What was saved"],
])
  for (const [state, done] of [
    ["signed", 35],
    ["with lessons left", 12],
  ] as const)
    test(`/${lang}/diploma/ ${state} is accessible and fits`, async ({ page }) => {
      await alreadyDone(page, slugs.slice(0, done));
      await page.addInitScript(() => localStorage.setItem("perdura.diploma", '{"name":"Ada Prueba"}'));
      await fits(page, `/${lang}/diploma/`, (page) => page.getByText(ready, { exact: true }).waitFor());
    });

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the diploma says it needs it, and looks for nothing", async ({ page }) => {
    await page.goto("/es/diploma/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tu diploma");
    const needed = page.locator("main noscript > p");
    await expect(needed).toBeVisible();
    await expect(needed).toHaveText("El diploma necesita JavaScript: tu progreso se lee de este navegador.");
    await expect(page.getByText("Buscando tu progreso…")).toBeHidden();
    await expect(page.getByRole("main").getByRole("button")).toHaveCount(0);
  });
});
