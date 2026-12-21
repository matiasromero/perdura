import type { Metadata } from "next";
import { Contents, date, referenceComponents, Reviewed } from "@/components/reference";
import En from "@/content/reference/versions.en.mdx";
import Es from "@/content/reference/versions.es.mdx";
import { checked, headings, sections } from "@/content/versions";
import { dictionaries, type Locale } from "@/i18n";
import { fillNodes } from "@/i18n/fill";
import { alternates, social } from "@/metadata";
import column from "@/components/column.module.css";

type Props = PageProps<"/[lang]/reference/versions">;

// Its path after the language.
const page = "reference/versions/";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang].versions;
  return {
    title: `${title} · Perdura`,
    description,
    alternates: alternates(lang, page),
    ...social(lang, page),
  };
}

// What the lessons were tested with, what is newer and what is not stable
// yet. The versions and dates come from versions.ts, the prose from the MDX.
export default async function VersionsPage({ params }: Props) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  const Body = { es: Es, en: En }[lang];

  return (
    <main
      id="content"
      className={`${column.column} ${column.stacked}`}
      data-pagefind-body=""
      data-pagefind-filter="kind:reference"
    >
      <h1>{t.versions.title}</h1>
      <p className={column.lead}>{t.versions.lead}</p>
      {/* A dated snapshot, with no promise of the next review. */}
      <p className={column.tested} data-pagefind-ignore="">
        {fillNodes(t.versions.reviewed, {
          date: <span>{date(lang, checked, { dateStyle: "long" })}</span>,
          notes: <a href="#sources">{t.versions.notes}</a>,
        })}
      </p>
      <Contents label={t.onThisPage} items={sections.map((id) => [id, headings[lang][id]])} />
      <Body components={referenceComponents(lang, headings[lang])} />
      <Reviewed lang={lang} title={t.versions.title} page={page} on={checked} />
    </main>
  );
}
