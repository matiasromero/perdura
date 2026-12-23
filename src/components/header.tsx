"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Dictionary, Locale } from "@/i18n";
import styles from "./header.module.css";

// Gets only the texts it needs: this component runs in the browser.
export function Header({
  lang,
  t,
  languages,
}: {
  lang: Locale;
  t: Pick<Dictionary, "skip" | "mainNav" | "path" | "nav" | "languageNav"> & {
    account: Pick<Dictionary["account"], "signIn" | "yours">;
  };
  languages: { locale: Locale; name: string }[];
}) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <header className={styles.header}>
      <a className={styles.skip} href="#content">
        {t.skip}
      </a>
      {/* Every page shows this link too: the home page brings a simulator. */}
      <Link className={styles.wordmark} href={`/${lang}/`} prefetch={false}>
        Perdura
      </Link>
      <nav aria-label={t.mainNav} className={styles.main}>
        {/* The page of a section is the current page; any page under it, the
            current section. A lesson is part of the path. */}
        {[
          { href: `/${lang}/path/`, under: `/${lang}/learn/`, text: t.path },
          { href: `/${lang}/reference/`, under: `/${lang}/reference/`, text: t.nav.reference },
          { href: `/${lang}/search/`, under: `/${lang}/search/`, text: t.nav.search },
        ].map(({ href, under, text }) => (
          <Link
            key={href}
            href={href}
            aria-current={
              pathname === href ? "page" : pathname.startsWith(under) ? "true" : undefined
            }
          >
            {text}
          </Link>
        ))}
      </nav>
      {/* The way in, or to the account once signed in. Both words are always
          there, one hidden, so the link keeps its width: the layout's first
          script picks one before the page is drawn. */}
      <Link
        className={styles.account}
        href={`/${lang}/account/`}
        // Every page shows this link: fetching the account page's code ahead
        // would make every page heavier, for a page seldom opened.
        prefetch={false}
        aria-current={pathname === `/${lang}/account/` ? "page" : undefined}
      >
        <span>{t.account.signIn}</span>
        <span>{t.account.yours}</span>
      </Link>
      <nav aria-label={t.languageNav} className={styles.languages}>
        {languages.map(({ locale, name }) => {
          const href = pathname.replace(/\/\w+/, `/${locale}`);
          return (
            <Link
              key={locale}
              href={href}
              hrefLang={locale}
              lang={locale}
              aria-label={`${locale.toUpperCase()}, ${name}`}
              aria-current={locale === lang ? "true" : undefined}
              onNavigate={(event) => {
                // Keeps the section and the simulator step when changing language.
                // An address with a section loads the page in full: only then
                // does the browser mark the section it points at. The lint rule
                // asks for the router, whose navigation is what loses the mark.
                event.preventDefault();
                const { search, hash } = window.location;
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                if (hash) window.location.assign(`${href}${search}${hash}`);
                else router.push(`${href}${search}`);
              }}
            >
              {locale.toUpperCase()}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
