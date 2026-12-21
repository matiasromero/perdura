import type { Dictionary } from "@/i18n";
import { repositoryUrl, version } from "@/site";
import styles from "./footer.module.css";

export function Footer({ lang, t }: { lang: string; t: Dictionary }) {
  return (
    <footer className={styles.footer}>
      <p>{t.disclaimer}</p>
      <a href={repositoryUrl}>{t.source}</a>
      <a href={`${repositoryUrl}/releases`}>
        {t.version} {version}
      </a>
      <a href={`/${lang}/privacy/`}>{t.privacyLink}</a>
    </footer>
  );
}
