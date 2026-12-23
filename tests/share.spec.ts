import AxeBuilder from "@axe-core/playwright";
import { levels } from "../src/content/lessons";
import { pathEn } from "../src/content/path.en";
import { pathEs } from "../src/content/path.es";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import { expect, test } from "./test";

const repository = "https://github.com/matiasromero/perdura";
// The address the pages give themselves: the deployment's, or the one of a build on this machine.
const site = (baseURL?: string) => (process.env.BASE_URL ? baseURL : "http://localhost:3000");

// What a link to a page shows where it is pasted: the page's own title and
// description, the site, the language and the picture of that language.
const shared = [
  {
    path: "/es/",
    title: "Perdura: aprendé Temporal de cero a producción",
    description: es.description,
  },
  {
    path: "/en/",
    title: "Perdura: learn Temporal from zero to production",
    description: en.description,
  },
  {
    path: "/es/learn/durable-execution/practice/",
    title: "Durable Execution en una pantalla · Práctica · Perdura",
    description: pathEs.lessons["durable-execution"].summary,
  },
  {
    path: "/en/learn/durable-execution/practice/",
    title: "Durable Execution on one screen · Practice · Perdura",
    description: pathEn.lessons["durable-execution"].summary,
  },
  {
    path: "/es/reference/timeouts-and-retries/",
    title: "Timeouts y reintentos · Perdura",
    description: es.sheet.description,
  },
  {
    path: "/en/reference/timeouts-and-retries/",
    title: "Timeouts and retries · Perdura",
    description: en.sheet.description,
  },
];

const locale = { es: "es_ES", en: "en_US" };
const alt = {
  es: "El proceso muere. El trabajo sigue. Perdura: aprendé Temporal de cero a producción",
  en: "The process dies. The work goes on. Perdura: learn Temporal from zero to production",
};

for (const { path, title, description } of shared) {
  test(`${path} shows its title, its description and a picture where it is shared`, async ({
    page,
    baseURL,
  }) => {
    const lang = path.slice(1, 3) as "es" | "en";
    const other = lang === "es" ? "en" : "es";
    await page.goto(path);
    const meta = (key: string) => page.locator(`meta[property="${key}"], meta[name="${key}"]`);
    await expect(page).toHaveTitle(title);
    for (const [key, content] of [
      ["og:title", title],
      ["og:description", description],
      ["og:type", "website"],
      ["og:site_name", "Perdura"],
      ["og:url", `${site(baseURL)}${path}`],
      ["og:locale", locale[lang]],
      ["og:locale:alternate", locale[other]],
      ["og:image", `${site(baseURL)}/${lang}/share.png`],
      ["og:image:width", "1200"],
      ["og:image:height", "630"],
      ["og:image:type", "image/png"],
      ["og:image:alt", alt[lang]],
      ["twitter:card", "summary_large_image"],
      ["twitter:title", title],
      ["twitter:description", description],
      ["twitter:image", `${site(baseURL)}/${lang}/share.png`],
    ])
      await expect(meta(key), `${key} of ${path}`).toHaveAttribute("content", content);
    // One picture, and one other language.
    await expect(meta("og:image")).toHaveCount(1);
    await expect(meta("og:locale:alternate")).toHaveCount(1);
  });
}

// The other pages give their own address, and the same picture.
const others = [
  "",
  "path/",
  "search/",
  "reference/",
  "reference/glossary/",
  "reference/versions/",
  "account/",
  "privacy/",
  "diploma/",
  "learn/retries/",
  "learn/retries/explanation/",
];
test("every kind of page gives its own address and the picture of its language", async ({
  page,
  baseURL,
}) => {
  for (const lang of ["es", "en"])
    for (const other of others) {
      const path = `/${lang}/${other}`;
      await page.goto(path);
      await expect(page.locator('meta[property="og:url"]'), path).toHaveAttribute(
        "content",
        `${site(baseURL)}${path}`,
      );
      await expect(page.locator('meta[property="og:image"]'), path).toHaveAttribute(
        "content",
        `${site(baseURL)}/${lang}/share.png`,
      );
      await expect(page.locator('meta[name="twitter:card"]'), path).toHaveAttribute(
        "content",
        "summary_large_image",
      );
    }
});

// The colours of the picture, from globals.css: the page, the dark blue and the text.
const colours = { page: "rgb(245, 250, 253)", navy: "rgb(4, 41, 92)", text: "rgb(9, 28, 56)" };

for (const lang of ["es", "en"]) {
  test(`/${lang}/share.png is a 1200 × 630 picture of the line`, async ({ page, request }) => {
    // At the address the pages give, without a redirect.
    const response = await request.get(`/${lang}/share.png`, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
    // A PNG gives its width and its height in its first chunk.
    const png = await response.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    // A language the site does not have has no picture. A mutation run builds
    // nothing ahead and renders every route on request, so it skips this.
    if (process.env.MUTATION !== "1")
      expect((await request.get("/fr/share.png", { maxRedirects: 0 })).status()).toBe(404);

    // The colour of some pixels, by x and y, and how many pixels of a band of
    // rows are exactly of a colour.
    const read = (points: [number, number][], bands: [number, number, string][]) =>
      page.evaluate(
        async ([data, points, bands]) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d")!;
          context.drawImage(image, 0, 0);
          const pixels = context.getImageData(0, 0, image.width, image.height).data;
          const at = (x: number, y: number) => {
            const i = (y * image.width + x) * 4;
            const colour = `rgb(${pixels[i]}, ${pixels[i + 1]}, ${pixels[i + 2]})`;
            return pixels[i + 3] === 255 ? colour : `${colour} see-through`;
          };
          const count = (top: number, bottom: number, colour: string) => {
            let n = 0;
            for (let y = top; y < bottom; y++)
              for (let x = 0; x < image.width; x++) if (at(x, y) === colour) n++;
            return n;
          };
          return {
            points: points.map(([x, y]) => at(x, y)),
            bands: bands.map(([top, bottom, colour]) => count(top, bottom, colour)),
          };
        },
        [png.toString("base64"), points, bands] as const,
      );
    const { page: light, navy, text } = colours;
    const { points, bands } = await read(
      [
        // The page fills the picture, to its corners.
        [0, 0],
        [1199, 629],
        // The line: 6 px of dark blue from x 80 to 1120, at y 400.
        [600, 399],
        [600, 400],
        [600, 405],
        [600, 406],
        [40, 403],
        [85, 403],
        [1115, 403],
        [1160, 403],
      ],
      [
        // Nothing at the top: the headline rests above the line, in dark blue,
        // one sentence on each of its two lines.
        [0, 180, navy],
        [180, 262, navy],
        [262, 272, navy],
        [272, 352, navy],
        [352, 400, navy],
        // Under the line, the title in the colour of the text, and no dark blue.
        [406, 630, navy],
        [0, 440, text],
        [440, 520, text],
      ],
    );
    expect(points).toEqual([light, light, light, navy, navy, light, light, navy, navy, light]);
    const [top, first, between, second, above, under, textAbove, title] = bands;
    expect([top, between, above, under, textAbove]).toEqual([0, 0, 0, 0, 0]);
    for (const band of [first, second, title]) expect(band).toBeGreaterThan(500);
  });
}

// The paths of every page after its language, from the data of the lessons.
const pages = [
  "",
  "path/",
  "reference/",
  "reference/timeouts-and-retries/",
  "reference/glossary/",
  "reference/versions/",
  "search/",
  "account/",
  "privacy/",
  ...levels.flatMap((level) =>
    level.lessons.flatMap(({ slug }) =>
      ["", "practice/", "explanation/", "recap/"].map((stage) => `learn/${slug}/${stage}`),
    ),
  ),
];

test("the sitemap lists every page in both languages once, with its translations", async ({
  request,
  baseURL,
}) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^application\/xml/);
  const xml = await response.text();
  const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => ({
    loc: /<loc>(.*?)<\/loc>/.exec(entry)![1],
    alternates: [...entry.matchAll(/<xhtml:link rel="alternate" hreflang="(.*?)" href="(.*?)" \/>/g)].map(
      ([, hreflang, href]) => `${hreflang} ${href}`,
    ),
  }));
  const at = (path: string) => `${site(baseURL)}${path}`;
  expect(entries).toEqual(
    ["es", "en"].flatMap((lang) =>
      pages.map((page) => ({
        loc: at(`/${lang}/${page}`),
        alternates: [
          `es ${at(`/es/${page}`)}`,
          `en ${at(`/en/${page}`)}`,
          `x-default ${at(page ? `/en/${page}` : "/")}`,
        ],
      })),
    ),
  );
  // 35 lessons of four stages and nine other pages, in two languages.
  expect(new Set(entries.map(({ loc }) => loc)).size).toBe(2 * (35 * 4 + 9));
});

// As every page until launch, and this one after it too. Nor is it in the
// sitemap: whoever comes from a search has no diploma yet.
test("the diploma asks search engines to leave it out", async ({ page }) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}/diploma/`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  }
});

test("robots.txt lets crawlers read every page and names the sitemap", async ({
  request,
  baseURL,
}) => {
  const response = await request.get("/robots.txt");
  expect(response.status()).toBe(200);
  expect(await response.text()).toBe(
    `User-Agent: *\nAllow: /\n\nSitemap: ${site(baseURL)}/sitemap.xml\n`,
  );
});

// Where to say a page is wrong: at the end of every stage of a lesson, and of
// each page of the reference. The issue names the page and holds its address.
const report = {
  es: {
    link: "¿Viste un error?",
    line: "¿Viste un error? El enlace abre un issue en GitHub; necesitás una cuenta.",
    lesson: "0.2 Durable Execution en una pantalla",
    stages: ["Idea", "Práctica", "Explicación", "Repaso"],
    reference: ["Timeouts y reintentos", "Glosario", "Versiones"],
  },
  en: {
    link: "Found a mistake?",
    line: "Found a mistake? The link opens an issue on GitHub; you need an account.",
    lesson: "0.2 Durable Execution on one screen",
    stages: ["Idea", "Practice", "Explanation", "Recap"],
    reference: ["Timeouts and retries", "Glossary", "Versions"],
  },
};

for (const [lang, t] of Object.entries(report)) {
  test(`every stage of a lesson and every page of the reference in ${lang} lead to a new issue about it`, async ({
    page,
    baseURL,
  }) => {
    const issue = (title: string, path: string) =>
      `${repository}/issues/new?title=${title}&body=${encodeURIComponent(site(baseURL)!)}${path}%0A%0A`;
    const stages = ["", "practice/", "explanation/", "recap/"];
    for (const [index, stage] of stages.entries()) {
      const path = `/${lang}/learn/durable-execution/${stage}`;
      await page.goto(path);
      const link = page.getByRole("main").getByRole("link", { name: t.link });
      await expect(link, path).toHaveCount(1);
      const line = page.getByRole("paragraph").filter({ has: page.getByRole("link", { name: t.link }) });
      // The title and the address, written for a URL by hand: the stage's
      // name has letters outside ASCII in Spanish.
      const title = encodeURIComponent(`${t.lesson}, ${t.stages[index]}: `);
      await expect(link, path).toHaveAttribute("href", issue(title, path.replaceAll("/", "%2F")));
      // The other stages have no line about the lesson: the link makes one.
      if (stage !== "recap/")
        await expect(line, path).toHaveText(t.line);
    }
    for (const [index, name] of ["timeouts-and-retries/", "glossary/", "versions/"].entries()) {
      const path = `/${lang}/reference/${name}`;
      await page.goto(path);
      const link = page.getByRole("main").getByRole("link", { name: t.link });
      await expect(link, path).toHaveAttribute(
        "href",
        issue(encodeURIComponent(`${t.reference[index]}: `), path.replaceAll("/", "%2F")),
      );
      await expect(
        page.getByRole("paragraph").filter({ has: page.getByRole("link", { name: t.link }) }),
        path,
      ).toHaveText(
        new RegExp(`\\. ${t.line.replace("?", "\\?")}$`),
      );
    }
  });
}

test("a stage with the link to report a mistake stays accessible", async ({ page }) => {
  await page.goto("/es/learn/durable-execution/practice/");
  const { violations } = await new AxeBuilder({ page }).setLegacyMode().analyze();
  expect(violations).toEqual([]);
});
