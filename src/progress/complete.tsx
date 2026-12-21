"use client";

import { useRef } from "react";
import { fillNodes } from "@/i18n/fill";
import { Mark } from "./mark";
import { SignIn } from "./sign-in";
import { complete, dismiss, where } from "./store";
import { useProgress } from "./use-progress";
import styles from "./progress.module.css";

type Texts = {
  complete: string;
  completed: string;
  browser: string;
  account: string;
  waiting: string;
  invite: string;
  dismiss: string;
  invitePrivacy: string;
  privacyLink: string;
  google: string;
  unreachable: string;
};

// The end of a recap: one button marks the lesson as completed, by its id.
// Progress lives in the browser, so without JavaScript there is nothing here.
export function Complete({ id, lang, t }: { id: string; lang: string; t: Texts }) {
  const state = useProgress();
  const saved = useRef<HTMLParagraphElement>(null);
  const progress = state?.progress;
  const done = !!progress?.done[id];
  return (
    <div className={styles.complete}>
      {state &&
        (done ? (
          // Saved, so dark blue.
          <p className={styles.saved} ref={saved} tabIndex={-1}>
            <Mark done />
            {t.completed} {t[where(state)]}.
          </p>
        ) : (
          <button
            type="button"
            className={styles.primary}
            onClick={() => {
              void complete(id);
              // The button gives way to the line that says the lesson is saved.
              // Stryker disable next-line OptionalChaining: the line is there by the next frame.
              requestAnimationFrame(() => saved.current?.focus());
            }}
          >
            {t.complete}
          </button>
        ))}
      {/* Once, after a lesson completed without an account, until it is closed. */}
      {done && !progress!.owner && !progress!.dismissed && (
        <div className={styles.invite}>
          <p>{t.invite}</p>
          <div className={styles.actions}>
            <SignIn lang={lang} className={styles.secondary} t={t} />
            <button type="button" className={styles.quiet} onClick={dismiss}>
              {t.dismiss}
            </button>
          </div>
          <p className={styles.note}>
            {fillNodes(t.invitePrivacy, {
              privacy: <a href={`/${lang}/privacy/`}>{t.privacyLink}</a>,
            })}
          </p>
        </div>
      )}
    </div>
  );
}
