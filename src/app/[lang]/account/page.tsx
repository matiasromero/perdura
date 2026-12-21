import type { Metadata } from "next";
import { lessons } from "@/content/path";
import { lessonPath } from "@/content/stages";
import { pathTexts } from "@/content/texts";
import { dictionaries, type Locale } from "@/i18n";
import { alternates, social } from "@/metadata";
import { AccountPanel } from "@/progress/account";
import column from "@/components/column.module.css";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/account">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang].account;
  return {
    title: `${title} · Perdura`,
    description,
    alternates: alternates(lang, "account/"),
    ...social(lang, "account/"),
  };
}

// The page is the same for everyone: who is signed in is asked by the browser.
export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  const texts = pathTexts[lang];
  // The island gets only the texts it shows.
  const { title, noScript, description, signIn, yours, ...account } = t.account;
  return (
    <main id="content" className={column.column}>
      <h1>{title}</h1>
      <noscript>
        <p>{noScript}</p>
      </noscript>
      <AccountPanel
        lang={lang}
        lessons={lessons.map(({ slug }) => ({
          id: slug,
          title: texts.lessons[slug].title,
          href: `/${lang}/${lessonPath(slug)}`,
        }))}
        t={{
          ...account,
          summary: t.progress.summary,
          browser: t.progress.browser,
          account: t.progress.account,
          waiting: t.progress.waiting,
        }}
      />
    </main>
  );
}
