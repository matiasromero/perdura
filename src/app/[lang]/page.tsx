import type { Metadata } from "next";
import Link from "next/link";
import { PathList } from "@/components/path-list";
import { repairWorkflow } from "@/components/workflow-code";
import { readyLessons } from "@/content/path";
import { dictionaries, type Locale } from "@/i18n";
import { alternates } from "@/metadata";
import { Simulator } from "@/simulator/simulator";
import styles from "./page.module.css";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return { alternates: alternates((await params).lang as Locale, "") };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang];

  return (
    <main id="content">
      <Simulator
        t={t.simulator}
        code={repairWorkflow}
        // Starts with the Worker waiting 3 days, ready to be killed.
        initialStep={1}
        intro={
          <div className={styles.intro}>
            <h1>
              {t.headline.map((sentence) => (
                <span key={sentence}>{sentence} </span>
              ))}
            </h1>
            <p>{t.lead}</p>
            <Link href={`/${lang}/learn/${readyLessons[0].slug}/`}>{t.start}</Link>
          </div>
        }
      />
      <PathList lang={lang} />
    </main>
  );
}
