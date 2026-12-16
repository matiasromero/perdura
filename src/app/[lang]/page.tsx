import type { Metadata } from "next";
import Link from "next/link";
import { dictionaries, locales, requireLocale } from "@/i18n";
import { repositoryUrl, version } from "@/site";
import { EventHistory } from "./event-history";
import styles from "./page.module.css";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]">): Promise<Metadata> {
  const lang = requireLocale((await params).lang);
  return {
    alternates: {
      canonical: `/${lang}/`,
      languages: { es: "/es/", en: "/en/", "x-default": "/" },
    },
  };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = requireLocale((await params).lang);
  const t = dictionaries[lang];

  return (
    <>
      <header className={styles.header}>
        <span className={styles.wordmark}>Perdura</span>
        <nav aria-label={t.languageNav} className={styles.languages}>
          {locales.map((locale) => (
            <Link
              key={locale}
              href={`/${locale}/`}
              hrefLang={locale}
              aria-label={`${locale.toUpperCase()}, ${dictionaries[locale].languageName}`}
              lang={locale}
              aria-current={locale === lang ? "true" : undefined}
            >
              {locale.toUpperCase()}
            </Link>
          ))}
        </nav>
      </header>

      <main>
        <div className={styles.process}>
          <div className={styles.intro}>
            <h1>
              {t.headline.map((sentence) => (
                <span key={sentence}>{sentence} </span>
              ))}
            </h1>
            <p className={styles.lead}>{t.lead}</p>
            <p className={styles.status}>{t.status}</p>
            <a className={styles.button} href={repositoryUrl}>
              {t.followProgress}
            </a>
          </div>

          <figure className={styles.worker}>
            <div className={styles.workerBar}>
              <code>repair.workflow.ts</code>
              <span>{t.workerRunning}</span>
            </div>
            <pre tabIndex={0} aria-label="repair.workflow.ts">
              <code>
                <span>
                  <b>export async function</b> repairWorkflow(id: string) {"{"}
                </span>
                <span>
                  {"  "}
                  <b>const</b> quote = <b>await</b> createQuote(id);
                </span>
                <span className={styles.active}>
                  {"  "}
                  <b>await</b> sleep(<i>&apos;3 days&apos;</i>);
                </span>
                <span>
                  {"  "}
                  <b>await</b> remindCustomer(id, quote);
                </span>
                <span>{"}"}</span>
              </code>
            </pre>
            <figcaption>{t.workerCaption}</figcaption>
          </figure>
        </div>

        <EventHistory t={t} />
      </main>

      <footer className={styles.footer}>
        <p>{t.disclaimer}</p>
        <a href={`${repositoryUrl}/releases`}>
          {t.version} {version}
        </a>
      </footer>
    </>
  );
}
