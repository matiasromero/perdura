import Form from "next/form";
import type { Ref } from "react";
import styles from "./search-form.module.css";

// The search field, on the search page, the reference index and the home page. It sends
// the words in ?q= to the search page: without JavaScript as a plain form, with
// it as a navigation on the client. `query` and `focus` are for the search
// page, which shows the words searched and puts the cursor in an empty field,
// and `field` lets it change the words when the address changes.
export function SearchForm({
  lang,
  label,
  submit,
  query,
  focus,
  field,
}: {
  lang: string;
  label: string;
  submit: string;
  query?: string;
  focus?: boolean;
  field?: Ref<HTMLInputElement>;
}) {
  return (
    <Form action={`/${lang}/search/`} role="search" className={styles.form}>
      <label htmlFor="q">{label}</label>
      <div className={styles.field}>
        <input
          ref={field}
          id="q"
          name="q"
          type="search"
          defaultValue={query}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          autoFocus={focus}
        />
        <button type="submit">{submit}</button>
      </div>
    </Form>
  );
}
