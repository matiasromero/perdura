import type { Metadata } from "next";
import {
  Contents,
  referenceComponents,
  referenceTexts,
  Reviewed,
  Tested,
} from "@/components/reference";
import { sheet } from "@/content/reference";
import En from "@/content/reference/timeouts-and-retries.en.mdx";
import Es from "@/content/reference/timeouts-and-retries.es.mdx";
import { dictionaries, type Locale } from "@/i18n";
import { alternates, social } from "@/metadata";
import column from "@/components/column.module.css";

type Props = PageProps<"/[lang]/reference/timeouts-and-retries">;

// Its path after the language.
const page = "reference/timeouts-and-retries/";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang].sheet;
  return {
    title: `${title} · Perdura`,
    description,
    alternates: alternates(lang, page),
    ...social(lang, page),
  };
}

// The questions of a developer who writes timeouts and retries, one section
// each. The headings come from reference.{es,en}.ts, the prose from the MDX.
export default async function SheetPage({ params }: Props) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  const { sections } = referenceTexts[lang];
  const Body = { es: Es, en: En }[lang];

  return (
    <main
      id="content"
      className={`${column.column} ${column.stacked}`}
      data-pagefind-body=""
      data-pagefind-filter="kind:reference"
    >
      <h1>{t.sheet.title}</h1>
      <p className={column.lead}>{t.sheet.lead}</p>
      <Tested lang={lang} />
      <Contents label={t.onThisPage} items={sheet.map(({ id }) => [id, sections[id]])} />
      <Body components={referenceComponents(lang, sections)} />
      <Reviewed lang={lang} title={t.sheet.title} page={page} />
    </main>
  );
}
