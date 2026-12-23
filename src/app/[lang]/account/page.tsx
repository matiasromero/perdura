import type { Metadata } from "next";
import { dictionaries, type Locale } from "@/i18n";
import { alternates, social } from "@/metadata";
import { AccountPanel } from "@/progress/account";
import { levelsOf } from "@/progress/levels";
import column from "@/components/column.module.css";
import styles from "@/progress/progress.module.css";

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
  // The island gets only the texts it shows.
  const { title, noScript, description, signIn, yours, ...texts } = t.account;
  const { browser, account, waiting, nowhere } = t.progress;
  return (
    <main id="content" className={column.column}>
      <h1>{title}</h1>
      <noscript>
        <p className={styles.needed}>{noScript}</p>
      </noscript>
      <AccountPanel
        lang={lang}
        levels={levelsOf(lang)}
        t={{
          ...texts,
          places: { browser, account, waiting, nowhere },
          start: t.home.start,
          continue: t.progress.continue,
          diplomaOpen: t.progress.diploma,
          expired: t.progress.expired,
          signIn: t.progress.signIn,
        }}
      />
    </main>
  );
}
