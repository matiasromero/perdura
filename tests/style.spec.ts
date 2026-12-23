import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, test } from "./test";

// docs/estilo.md, in what a search finds without error: a verb or a pronoun
// of "tú", and the words the guide replaces that have one meaning only. A form
// that is also a noun or a third person ("usa", "copias", "aviso") is left to
// whoever reads the text.

// NOT CONVERTED YET. The lessons and the examples are rewritten after this
// test, and other lines of work own these blocks of es.ts. Whoever joins the
// branches empties both lists: the test then holds for the whole site.
const PENDING_FILES = ["src/content/lessons/saga", "src/content/lessons/replay-in-ci", "examples/saga/", "examples/replay-in-ci/"];
const PENDING_BLOCKS = ["home.simulator", "simulator", "change", "lostAnswer", "progress", "account", "privacyPage"];

// Whole words only. \b does not know that "á" is a letter.
const word = (source: string, flags = "giu") =>
  new RegExp(`(?<![\\p{L}\\d_])(?:${source})(?![\\p{L}\\d_])`, flags);

// The present of "tú", for the verbs that are not also a noun.
const present =
  "abres adelantas adoptas agregas anotas apagas aprendes aprietas apruebas arrancas atrapas borras buscas cambias cancelas cierras comparas compruebas conectas configuras confirmas conoces construyes corres corriges creas crees debes decides declaras defines dejas descubres despliegas detienes devuelves dices divides ejecutas eliges eliminas emites empiezas enciendes encuentras entiendes entras envías eres escribes estudias evitas filtras frenas guardas haces importas indicas inicias instalas intentas lanzas lees levantas llamas llegas llevas logras matas mides miras modelas modificas monitoreas mueres mueves necesitas observas olvidas operas pasas permites pides piensas pierdes pones practicas predices prendes publicas puedes quieres quitas rechazas recibes recuerdas recuperas reduces reinicias reintentas renuevas repartes repites reseteas resuelves respondes revisas rompes sabes sacas sales separas sigues sobrevives subes terminas tienes tocas traes tratas usas verificas vienes vuelves";

// What is found, and what the guide says in its place.
const rules: [RegExp, string][] = [
  // "TI" in capitals is something else.
  [word("[Tt]ú|ti|contigo", "gu"), "vos"],
  [word(present.replaceAll(" ", "|")), "presente de vos: -ás, -és, -ís"],
  [word("(?:haz|pon|ten)(?:me|te|lo|la|los|las|le|les)?"), "imperativo de vos: hacé, poné, tené"],
  // "Úsalo", "compruébalo": with a pronoun, only "tú" is stressed that early.
  [word("\\p{L}*[áéíóú]\\p{L}*[aei](?:me|te|nos|se)?(?:lo|la|los|las|me|te)"), "imperativo de vos, sin tilde: usalo"],
  [word("has\\s+\\p{L}+(?:ado|ido|to|so|cho)"), "pretérito simple: viste"],
  [/¡/gu, "sin signos de exclamación"],
  [word("por favor"), "sin “por favor”"],
  [word("aquí"), "acá"],
  [word("allí"), "ahí"],
  [word("luego|tras"), "después"],
  [word("puls(?:ar|a|á|as|ás|e|es|en|ando|aste|ó)"), "apretar"],
  [word("correos?"), "mail"],
  [word("portátil(?:es)?"), "notebook"],
  [word("mont(?:ar|as|ás|á|amos|ado|ada)"), "levantar, instalar"],
  [word("(?:la|una|su) cita"), "la visita del técnico"],
  [word("tiendas?"), "locales"],
  [word("mensajeros?"), "cadete"],
  [word("papeles"), "roles"],
  [word("cerca de \\d"), "alrededor de"],
  [word("de todos modos"), "igual"],
  [word("este curso"), "estas lecciones"],
  [word("atasc\\p{L}+"), "trabada"],
  [word("deploy[aáeéó]\\p{L}*"), "desplegar"],
  [word("fallos?"), "falla"],
  [word("(?:soport|toler)\\p{L}+ repetirse"), "puede repetirse sin daño"],
  [word("latidos?"), "señal de vida"],
  [word("children"), "hijos"],
  [word("(?<!variables? de )entornos?"), "ambiente"],
  [word("servidor(?:es)? propios?|propios? servidor(?:es)?"), "self-hosted"],
  [word("sistema de cobros"), "sistema de pagos"],
  [word("ciclos?(?! de vida)"), "bucle"],
  [word("tableros?"), "dashboard"],
];
// Stressed as early and ending like a pronoun, yet no order of "tú": four
// nouns, an infinitive ("recordárselo"), a gerund ("pasándoselo") and the order
// of "vos" with two pronouns ("pasámelo"), stressed right before them. "Tú"
// is stressed earlier ("pásamelo"), but for "dímelo" and "díselo".
const noOrder =
  /^(?:límite|trámite|satélite|intérprete)$|[áéí]r(?:se|me|te|nos)?l[oa]s?$|ndo(?:se|me|te|nos)l[oa]s?$|^(?!dí)\p{L}+[áéí](?:me|te|se|nos)l[oa]s?$/iu;

// The titles every lesson repeats, by the id that never changes, and what a
// lesson says of its own for the other two: an order of "vos", as in "Matá un
// Worker" or "Buscalas".
const titles: Record<string, [RegExp, string]> = {
  check: [/^Comprobá lo que entendiste$/, "Comprobá lo que entendiste"],
  takeaway: [/^Lo que te llevás$/, "Lo que te llevás"],
  run: [/^\p{L}+(?:[áéí]|[aei]l[oa]s?) /u, "una orden de vos: Comprobalo en tu máquina"],
  extend: [/^\p{L}+(?:[áéí]|[aei]l[oa]s?) /u, "una orden de vos: Agregá un paso"],
};

// Spaces in place of what is not text, so each line keeps its number.
const blank = (text: string) => text.replace(/[^\n]/g, " ");

// The key each line of the dictionary is under, as "home.simulator.question".
function keys(source: string) {
  const path: string[] = [];
  return source.split("\n").map((line) => {
    const [, indent, key] = /^( +)(\w+):/.exec(line) ?? [];
    if (key) path.splice(indent.length / 2 - 1, Infinity, key);
    return path.join(".");
  });
}

// The text of a file a person reads, line by line. Of TypeScript, its strings
// that are not keys, without the other names of the glossary and the words the
// search drops, which are there to be searched for. Of MDX and Markdown,
// everything but code, addresses and the attributes that are not text.
function prose(file: string, source: string) {
  if (file.endsWith(".ts")) {
    const under = keys(source);
    return source
      .replace(/spanish: \[[^\]]*\]|stopWords:[^"]*"[^"]*"/g, blank)
      .split("\n")
      .map((line, index) =>
        PENDING_BLOCKS.some((block) => `${under[index]}.`.startsWith(`${block}.`))
          ? ""
          : [...line.matchAll(/"((?:[^"\\]|\\.)*)"(?!:)/g)].map(([, text]) => text.replace(/`[^`]*`/g, " ")).join(" · "),
      );
  }
  return source
    .replace(/^ *```[^]*?^ *```/gm, blank)
    .replace(/`[^`\n]*`/g, blank)
    .replace(/\]\([^)\n]*\)/g, blank)
    .replace(
      /\b(?:id|to|path|right|as|href|file|only|scope|of|from|at|end|unit|section|docs|deployedAfter)=(?:"[^"\n]*"|\{[^}\n]*\})/g,
      blank,
    )
    .split("\n");
}

function faults(file: string, source: string) {
  const text = prose(file, source);
  return source.split("\n").flatMap((line, index) => {
    const at = `${file}:${index + 1}`;
    const [, id, title] = /<h2 id="(check|takeaway|run|extend)">(.*)<\/h2>/.exec(line) ?? [];
    return [
      ...(id && !titles[id][0].test(title) ? [`${at} ${title} → ${titles[id][1]}`] : []),
      ...rules.flatMap(([rule, say]) =>
        [...text[index].matchAll(rule)]
          .filter(([found]) => !noOrder.test(found))
          .map(([found]) => `${at} ${found} → ${say}`),
      ),
    ];
  });
}

const files = [
  "src/i18n/es.ts",
  ...readdirSync("src/content", { recursive: true, encoding: "utf8" })
    .filter((file) => /\.es\.\w+$/.test(file))
    .map((file) => `src/content/${file}`),
  ...readdirSync("examples").map((folder) => `examples/${folder}/README.md`),
]
  .filter((file) => existsSync(file) && !PENDING_FILES.some((pending) => file.startsWith(pending)))
  .sort();

test("the Spanish of the site is written as the style guide says", () => {
  // The dictionary, the path, the glossary, the names of the reference and its two pages.
  expect(files.length).toBeGreaterThan(5);
  const found = files.flatMap((file) => faults(file, readFileSync(file, "utf8")));
  expect(found, `docs/estilo.md:\n${found.join("\n")}`).toEqual([]);
});

test("the search for style finds what the guide replaces, and not what it keeps", () => {
  const mdx = [
    "Si quieres, úsalo aquí. Tú decides: pon el `timeout` y luego compruébalo.",
    '<h2 id="check">Comprueba lo que entendiste</h2>',
    "```ts",
    "const children = fallo; // luego",
    "```",
    '<Lesson to="children" /> El fallo se ve en [el correo](https://example.com/correo/aqui).',
    "Si querés, usalo acá. Vos decidís: poné el `timeout` y después comprobalo.",
    "Usa el límite del Worker para recordárselo, que el presupuesto falló en el ciclo de vida.",
    '<h2 id="run">Ejecutalo en tu máquina</h2>',
    "¿Estudias en dos dispositivos? Mientras entras, decíselo y pasámelo. Nunca “díselo” ni “pásamelo”.",
    '<h2 id="run">Matá un Worker a mitad de la copia</h2>',
    '<h2 id="run">Mata un Worker a mitad de la copia</h2>',
    '<h2 id="extend">Escribí el test que faltaba</h2>',
    '<h2 id="extend">Escribe el test que faltaba</h2>',
  ].join("\n");
  expect(faults("lesson.es.mdx", mdx)).toEqual([
    "lesson.es.mdx:1 Tú → vos",
    "lesson.es.mdx:1 quieres → presente de vos: -ás, -és, -ís",
    "lesson.es.mdx:1 decides → presente de vos: -ás, -és, -ís",
    "lesson.es.mdx:1 pon → imperativo de vos: hacé, poné, tené",
    "lesson.es.mdx:1 úsalo → imperativo de vos, sin tilde: usalo",
    "lesson.es.mdx:1 compruébalo → imperativo de vos, sin tilde: usalo",
    "lesson.es.mdx:1 aquí → acá",
    "lesson.es.mdx:1 luego → después",
    "lesson.es.mdx:2 Comprueba lo que entendiste → Comprobá lo que entendiste",
    "lesson.es.mdx:6 correo → mail",
    "lesson.es.mdx:6 fallo → falla",
    "lesson.es.mdx:10 Estudias → presente de vos: -ás, -és, -ís",
    "lesson.es.mdx:10 entras → presente de vos: -ás, -és, -ís",
    "lesson.es.mdx:10 díselo → imperativo de vos, sin tilde: usalo",
    "lesson.es.mdx:10 pásamelo → imperativo de vos, sin tilde: usalo",
    "lesson.es.mdx:12 Mata un Worker a mitad de la copia → una orden de vos: Comprobalo en tu máquina",
    "lesson.es.mdx:14 Escribe el test que faltaba → una orden de vos: Agregá un paso",
  ]);
  const dictionary = [
    "export const es = {",
    '  title: "Si tienes un fallo, míralo en `children`",',
    '  stopWords: "tienes usas",',
    '  spanish: ["latido", "aviso"],',
    '  "latido": "Una señal de vida",',
    "};",
  ].join("\n");
  expect(faults("dictionary.ts", dictionary)).toEqual([
    "dictionary.ts:2 tienes → presente de vos: -ás, -és, -ís",
    "dictionary.ts:2 míralo → imperativo de vos, sin tilde: usalo",
    "dictionary.ts:2 fallo → falla",
  ]);
});
