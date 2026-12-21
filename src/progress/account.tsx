"use client";

import { useState } from "react";
import { fill, fillNodes } from "@/i18n/fill";
import { Mark } from "./mark";
import { SignIn } from "./sign-in";
import { deleteAccount, signOut, sync, where } from "./store";
import type { Lesson } from "./continue-script";
import { useProgress } from "./use-progress";
import styles from "./progress.module.css";

export type AccountTexts = {
  loading: string;
  signedOut: string;
  google: string;
  unreachable: string;
  privacy: string;
  privacyLink: string;
  failed: string;
  unavailable: string;
  retry: string;
  name: string;
  email: string;
  progress: string;
  none: string;
  summary: string;
  browser: string;
  account: string;
  waiting: string;
  signOut: string;
  signOutHelp: string;
  signOutFailed: string;
  delete: string;
  deleteTitle: string;
  deleteWhat: string;
  deleteYes: string;
  deleteNo: string;
  deleted: string;
  deleteFailed: string;
};

// What is asked takes the focus as it appears. One function for every render:
// React calls it only when the element comes and goes.
const focus = (node: HTMLElement | null) => node?.focus();

// The account page, filled in the browser: who is signed in, their progress,
// and the ways out. Signed out, the way in.
export function AccountPanel({
  lang,
  lessons,
  t,
}: {
  lang: string;
  lessons: Lesson[];
  t: AccountTexts;
}) {
  const state = useProgress(true);
  const [failure, setFailure] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [deleted, setDeleted] = useState(false);

  if (deleted) return <p role="status">{t.deleted}</p>;
  // Until the server answers, or says it cannot.
  if (!state || (state.account === undefined && !state.offline))
    return <p role="status">{t.loading}</p>;

  const { account, progress, offline } = state;
  // Google sends the person back here with ?error= when the sign-in failed.
  // Read only now, in the browser: the server's HTML says "loading".
  const refused = new URLSearchParams(location.search).has("error");
  const completed = lessons.filter(({ id }) => progress.done[id]);
  // A failure stays said until another one replaces it, or the page changes.
  const attempt = (action: () => Promise<void>, failed: string) => () => {
    action().catch(() => setFailure(failed));
  };

  const progressPart = (
    <section className={styles.part} aria-labelledby="progress">
      <h2 id="progress">{t.progress}</h2>
      <p>
        {fill(t.summary, { done: completed.length, total: lessons.length })} · {t[where(state)]}
      </p>
      {completed.length ? (
        <ul className={styles.lessons} role="list">
          {completed.map(({ id, title, href }) => (
            <li key={id}>
              <Mark done />
              <a href={href}>{title}</a>
            </li>
          ))}
        </ul>
      ) : (
        <p>{t.none}</p>
      )}
    </section>
  );

  if (!account)
    return (
      <>
        {refused && <p role="alert">{t.failed}</p>}
        {offline ? (
          <div role="alert">
            <p>{t.unavailable}</p>
            <button type="button" className={styles.secondary} onClick={() => void sync(true)}>
              {t.retry}
            </button>
          </div>
        ) : (
          <>
            <p>{t.signedOut}</p>
            <div className={styles.actions}>
              <SignIn lang={lang} className={styles.primary} t={t} />
            </div>
            <p className={styles.note}>
              {fillNodes(t.privacy, { privacy: <a href={`/${lang}/privacy/`}>{t.privacyLink}</a> })}
            </p>
          </>
        )}
        {progressPart}
      </>
    );

  return (
    <>
      <div className={styles.person}>
        {account.image && (
          // A small picture from Google: nothing to optimize, and next/image
          // would need Google's addresses in next.config.ts.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={account.image} alt="" width={48} height={48} referrerPolicy="no-referrer" />
        )}
        <dl>
          <dt>{t.name}</dt>
          <dd>{account.name}</dd>
          <dt>{t.email}</dt>
          <dd>{account.email}</dd>
        </dl>
      </div>
      {progressPart}
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} onClick={attempt(signOut, t.signOutFailed)}>
          {t.signOut}
        </button>
        <p className={styles.note}>{t.signOutHelp}</p>
      </div>
      <section className={styles.part} aria-labelledby="delete">
        <h2 id="delete">{t.deleteTitle}</h2>
        {confirming ? (
          <div className={styles.warning} ref={focus} tabIndex={-1}>
            <p>{t.deleteWhat}</p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primary}
                onClick={attempt(() => deleteAccount().then(() => setDeleted(true)), t.deleteFailed)}
              >
                {t.deleteYes}
              </button>
              <button type="button" className={styles.quiet} onClick={() => setConfirming(false)}>
                {t.deleteNo}
              </button>
            </div>
          </div>
        ) : (
          <div className={styles.actions}>
            <button type="button" className={styles.secondary} onClick={() => setConfirming(true)}>
              {t.delete}
            </button>
          </div>
        )}
      </section>
      {failure && <p role="alert">{failure}</p>}
    </>
  );
}
