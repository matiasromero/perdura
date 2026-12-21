import { readFile, readdir, rm } from "node:fs/promises";
import { join, sep } from "node:path";
import * as pagefind from "pagefind";

// The search index is made from the finished pages, so this runs after a build
// and before the one that is published. Next.js keeps those pages in server/app,
// or in server/route-cache when the host has a build adapter, as Vercel does.
// Its server also copies them there as it serves them: the address of a page
// tells the copies apart.
const cache = ".next/server/route-cache/APP_PAGE";
const roots = [".next/server/app", ...(await list(cache)).map((route) => join(cache, route, "$"))];
const pages = new Map();
for (const root of roots)
  for (const file of await list(root, true)) {
    const [, path] = /^((?:es|en)(?:\/.*)?)\.html$/.exec(file.split(sep).join("/")) ?? [];
    if (path) pages.set(`/${path}/`, join(root, file));
  }
if (!pages.size) fail([`no prerendered page under ${roots.join(", ")}`]);

// Pagefind joins the text of some neighbours with nothing between them: a term
// and its definition, the head of a row and its first cell, the caption of a
// table or of a code block and what follows. The words would read as one
// ("TimeoutQué mide") and nobody could search for them, so each of those gets a
// space before it closes. The column heads of a table are left out of the index:
// they are labels, and every excerpt of a row would start with them.
const readable = (html) =>
  html.replace(/<\/(dt|th|caption|figcaption)>/g, " </$1>").replace(/<thead/g, "<thead data-pagefind-ignore");

const { index, errors } = await pagefind.createIndex();
if (!index) fail(errors);
for (const [url, file] of [...pages].sort())
  fail((await index.addHTMLFile({ url, content: readable(await readFile(file, "utf8")) })).errors);
// Pagefind leaves the files of an earlier index where they are.
await rm("public/pagefind", { recursive: true, force: true });
fail((await index.writeFiles({ outputPath: "public/pagefind" })).errors);
await pagefind.close();

// A site without search must not be published by mistake: every page exists in
// both languages, so the two indexes hold the same number of pages.
const { languages } = JSON.parse(await readFile("public/pagefind/pagefind-entry.json", "utf8"));
const { es, en } = languages;
if (!es?.page_count || es.page_count !== en?.page_count)
  fail([`the search index has ${es?.page_count ?? 0} pages in Spanish and ${en?.page_count ?? 0} in English`]);
console.log(`Search index: ${es.page_count} pages in each language.`);

async function list(folder, recursive = false) {
  // A folder that is not there has no pages: the count above says if any are missing.
  return readdir(folder, { recursive }).catch(() => []);
}

function fail(errors) {
  if (errors.length) throw new Error(errors.join("\n"));
}
