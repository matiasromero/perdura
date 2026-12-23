import type { Metadata } from "next";
import { dictionaries, type Locale } from "@/i18n";
import { fillNodes } from "@/i18n/fill";
import { alternates, social } from "@/metadata";
import { repositoryUrl } from "@/site";
import column from "@/components/column.module.css";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const { title, description } = dictionaries[lang].privacyPage;
  return {
    title: `${title} · Perdura`,
    description,
    alternates: alternates(lang, "privacy/"),
    ...social(lang, "privacy/"),
  };
}

// When this page last changed in what it says. Change it with the page.
const reviewed = "2026-12-23";

// What the site keeps and why, as the code does it: src/auth, src/db and, in the
// browser, src/progress.
export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const lang = (await params).lang as Locale;
  const t = dictionaries[lang].privacyPage;
  return (
    <main id="content" className={column.column}>
      <h1>{t.title}</h1>
      <p>{t.lead}</p>

      <h2 id="without">{t.without}</h2>
      <p>{t.withoutText}</p>
      <p>{t.tab}</p>
      <p>{t.name}</p>

      <h2 id="with">{t.with}</h2>
      <p>
        {fillNodes(t.asked, {
          scopes: (
            <>
              <code>openid</code>, <code>email</code>, <code>profile</code>
            </>
          ),
        })}
      </p>
      <p>{t.stored}</p>
      <ul>
        {t.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p>{t.cookies}</p>
      <p>{t.photo}</p>
      <p>{t.purpose}</p>

      <h2 id="not">{t.not}</h2>
      <ul>
        {t.notItems.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h2 id="where">{t.where}</h2>
      <p>{t.whereText}</p>

      <h2 id="delete">{t.delete}</h2>
      <p>
        {fillNodes(t.deleteText, { account: <a href={`/${lang}/account/`}>{t.accountLink}</a> })}
      </p>
      <p>{t.deleteHere}</p>
      <p>{t.deleteLeft}</p>

      <h2 id="who">{t.who}</h2>
      <p>{fillNodes(t.whoText, { repository: <a href={`${repositoryUrl}/issues`}>{t.repository}</a> })}</p>
      <p>
        {fillNodes(t.reviewed, {
          date: new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(
            new Date(reviewed),
          ),
        })}
      </p>
    </main>
  );
}
