"use client";

import { useState } from "react";
import { signIn } from "./store";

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
