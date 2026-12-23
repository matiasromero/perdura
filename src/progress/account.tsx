"use client";

import { useRef, useState, type RefObject } from "react";
import type { Dictionary } from "@/i18n";
import { fill, fillNodes } from "@/i18n/fill";
import type { Level } from "./levels";
import { Lessons, Overview } from "./overview";
import { Expired, SignIn } from "./sign-in";
import { completed, deleteAccount, getSnapshot, goOn, signOut, sync, where } from "./store";
import { useProgress } from "./use-progress";
import styles from "./account.module.css";
import shared from "./progress.module.css";

export type AccountTexts = Omit<
  Dictionary["account"],
  "signIn" | "yours" | "title" | "description" | "noScript"
> & {
  // Where progress is kept.
  places: Record<ReturnType<typeof where>, string>;
  start: string;
  continue: string;
  diplomaOpen: string;
  expired: string;
  signIn: string;
};

// What is asked, or said, takes the focus as it appears. One function for every
// render: React calls it only when the element comes and goes.
const focus = (node: HTMLElement | null) => node?.focus();

// What was pressed goes away: the focus goes to what there is instead, by the
// next frame.
const focusNext = (to: RefObject<HTMLElement | null>) =>
  // Stryker disable next-line OptionalChaining: it is there by then, unless the reader has left the page.
  requestAnimationFrame(() => to.current?.focus());

// The account page, filled in the browser: who is signed in, their progress,
// and the ways out. Signed out, the way in.
export function AccountPanel({
  lang,
  levels,
  t,
}: {
  lang: string;
  levels: Level[];
  t: AccountTexts;
}) {
  const state = useProgress(true);
  const [failure, setFailure] = useState<string>();
  // Whose account is about to be deleted: someone else may sign in, in another tab.
  const [confirming, setConfirming] = useState<string>();
  const [deleted, setDeleted] = useState(false);
  // Signed out here: it is said on top.
  const [signedOut, setSignedOut] = useState(false);
  // The first line of the panel, whichever it is, and the button that asks.
  const line = useRef<HTMLParagraphElement>(null);
  const ask = useRef<HTMLButtonElement>(null);

  if (deleted)
    return (
      <p role="status" ref={focus} tabIndex={-1}>
        {t.deleted}
      </p>
    );
  // Until the server answers, or says it cannot.
  if (!state || (state.account === undefined && !state.offline))
    return (
      <p role="status" className={shared.loading}>
        {t.loading}
      </p>
    );

  const { account, progress, offline } = state;
  // Signed in again, in another tab, where the account may be deleted too: that
  // the progress is still in it is no longer sure.
  if (account && signedOut) setSignedOut(false);
  // Google sends the person back here with ?error= when the sign-in failed.
  // Read only now, in the browser: the server's HTML says "loading".
  const refused = new URLSearchParams(location.search).has("error") && <p role="alert">{t.failed}</p>;

  if (progress.expired)
    return (
      <div className={`${styles.panel} ${shared.tall}`}>
        <div className={styles.way} ref={line} tabIndex={-1}>
          {refused}
          <Expired lang={lang} className={shared.primary} t={t}>
            <button
              type="button"
              className={shared.quiet}
              onClick={() => {
                goOn();
                focusNext(line);
              }}
            >
              {t.goOn}
            </button>
          </Expired>
        </div>
      </div>
    );

  const lessons = levels.flatMap((level) => level.lessons);
  const total = lessons.length;
  const left = total - completed(lessons, progress.done).length;
  // A failure is said beside what was asked, and said again if it fails again.
  const attempt = (action: () => Promise<void>, failed: string) => {
    setFailure(undefined);
    action().catch(() => setFailure(failed));
  };
  const failed = (text: string) => failure === text && <p role="alert">{text}</p>;

  const retry = async () => {
    await sync(true);
    if (getSnapshot().offline) throw new Error();
    focusNext(line);
  };

  return (
    <div className={styles.panel}>
      {account ? (
        <p className={styles.who} ref={line} tabIndex={-1}>
          {account.image && (
            // A small picture from Google: nothing to optimize, and next/image
            // would need Google's addresses in next.config.ts.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={account.image} alt="" width={32} height={32} referrerPolicy="no-referrer" />
          )}
          <strong>{account.name}</strong>
          <span>{account.email}</span>
        </p>
      ) : (
        <div className={styles.way}>
          {refused}
          {signedOut && (
            // What the account never got is still in this browser: it is counted below.
            <p role="status" ref={focus} tabIndex={-1}>
              {left < total ? t.outExcept : t.out}
            </p>
          )}
          {offline ? (
            <>
              <p role="alert" ref={line} tabIndex={-1}>
                {t.unavailable}
              </p>
              <div className={shared.actions}>
                <button type="button" className={shared.secondary} onClick={() => attempt(retry, t.stillUnavailable)}>
                  {t.retry}
                </button>
                {failed(t.stillUnavailable)}
              </div>
            </>
          ) : (
            <>
              <p ref={line} tabIndex={-1}>
                {t.signedOut}
              </p>
              <div className={shared.actions}>
                <SignIn lang={lang} className={shared.primary} t={t} />
              </div>
              <p className={shared.note}>
                {fillNodes(t.privacy, { privacy: <a href={`/${lang}/privacy/`}>{t.privacyLink}</a> })}
              </p>
            </>
          )}
        </div>
      )}

      <Overview lang={lang} levels={levels} state={state} t={t} />

      <div className={styles.side}>
        {/* With every lesson done, the progress leads to the diploma itself. */}
        {left > 0 && (
          <section className={styles.diploma} aria-labelledby="diploma">
            <span className={styles.sheet} aria-hidden="true" />
            <h2 id="diploma">{t.diploma}</h2>
            <p>{fill(left === 1 ? t.diplomaLeftOne : t.diplomaLeft, { left, total })}</p>
            <a href={`/${lang}/diploma/`}>{t.diplomaLink}</a>
          </section>
        )}
        {account && (
          <>
            <section aria-labelledby="session">
              <h2 id="session">{t.session}</h2>
              <p>{fill(t.signedIn, { email: account.email })}</p>
              <button
                type="button"
                className={shared.secondary}
                onClick={() => attempt(() => signOut().then(() => setSignedOut(true)), t.signOutFailed)}
              >
                {t.signOut}
              </button>
              {failed(t.signOutFailed)}
              <p className={shared.note}>{t.signOutHelp}</p>
            </section>
            <section aria-labelledby="delete">
              <h2 id="delete">{t.deleteTitle}</h2>
              {confirming === account.id ? (
                <div className={styles.warning} ref={focus} tabIndex={-1}>
                  <p>{t.deleteWhat}</p>
                  <div className={shared.actions}>
                    <button
                      type="button"
                      className={shared.primary}
                      onClick={() => attempt(() => deleteAccount().then(() => setDeleted(true)), t.deleteFailed)}
                    >
                      {t.deleteYes}
                    </button>
                    <button
                      type="button"
                      className={shared.quiet}
                      onClick={() => {
                        setConfirming(undefined);
                        focusNext(ask);
                      }}
                    >
                      {t.deleteNo}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p>{t.deleteLead}</p>
                  <button
                    ref={ask}
                    type="button"
                    className={`${shared.quiet} ${styles.delete}`}
                    onClick={() => setConfirming(account.id)}
                  >
                    {t.delete}
                  </button>
                </>
              )}
              {failed(t.deleteFailed)}
            </section>
          </>
        )}
      </div>

      <Lessons lang={lang} levels={levels} done={progress.done} t={t} />
    </div>
  );
}
