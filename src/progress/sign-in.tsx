"use client";

import { useState, type ReactNode } from "react";
import { fill } from "@/i18n/fill";
import { signIn } from "./store";
import styles from "./progress.module.css";

// Leaves for Google and comes back to this same page. A sign-in that Google
// refuses ends on the account page, which says so.
export function SignIn({
  lang,
  className,
  t,
}: {
  lang: string;
  className: string;
  t: { google: string; unreachable: string };
}) {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() =>
          signIn(location.pathname, `/${lang}/account/`).catch(() => setFailed(true))
        }
      >
        {t.google}
      </button>
      {failed && <p role="alert">{t.unreachable}</p>}
    </>
  );
}

// Instead of how far the reader is, once the account's session expired: it is
// still there, and this is the way to it. `children` goes beside the button.
export function Expired({
  lang,
  className,
  children,
  t,
}: {
  lang: string;
  className: string;
  children?: ReactNode;
  t: { expired: string; signIn: string; google: string; unreachable: string };
}) {
  return (
    <>
      <p>{fill(t.expired, { signIn: t.signIn })}</p>
      <div className={styles.actions}>
        <SignIn lang={lang} className={className} t={t} />
        {children}
      </div>
    </>
  );
}
