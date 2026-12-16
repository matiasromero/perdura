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
  t: Pick<Dictionary, "skip" | "mainNav" | "path" | "languageNav">;
  languages: { locale: Locale; name: string }[];
}) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <header className={styles.header}>
      <a className={styles.skip} href="#content">
        {t.skip}
      </a>
      <Link className={styles.wordmark} href={`/${lang}/`}>
        Perdura
      </Link>
      <nav aria-label={t.mainNav}>
        <Link
          href={`/${lang}/path/`}
          aria-current={pathname.endsWith("/path/") ? "page" : undefined}
        >
          {t.path}
        </Link>
      </nav>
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
                event.preventDefault();
                const { search, hash } = window.location;
                router.push(`${href}${search}${hash}`);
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
