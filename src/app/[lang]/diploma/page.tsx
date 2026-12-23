import type { Metadata } from "next";
import { dictionaries, type Locale } from "@/i18n";
import { alternates, social } from "@/metadata";
import { Diploma } from "@/progress/diploma";
import { levelsOf } from "@/progress/levels";
import { siteUrl, version } from "@/site";
import styles from "@/progress/diploma.module.css";
import shared from "@/progress/progress.module.css";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/diploma">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang].diploma;
  return {
    title: `${title} · Perdura`,
    description,
    alternates: alternates(lang, "diploma/"),
    ...social(lang, "diploma/"),
    // Whoever comes from a search has none yet. It stays after the launch, when
    // the layout's goes.
    robots: { index: false },
  };
}

// The page is the same for everyone: whose diploma it is, only the browser knows.
export default async function DiplomaPage({ params }: PageProps<"/[lang]/diploma">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];
  // The island gets only the texts it shows.
  const { title, description, noScript, ...texts } = t.diploma;
  const { nowhere, expired, signIn } = t.progress;
  const { google, unreachable } = t.account;
  return (
    <main id="content" className={styles.page}>
      <h1>{title}</h1>
      <noscript>
        <p className={shared.needed}>{noScript}</p>
      </noscript>
      <Diploma
        lang={lang}
        levels={levelsOf(lang)}
        source={`${new URL(siteUrl).host} · ${version}`}
        t={{
          ...texts,
          start: t.home.start,
          continue: t.progress.continue,
          nowhere,
          expired,
          signIn,
          google,
          unreachable,
        }}
      />
    </main>
  );
}
