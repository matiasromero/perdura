"use client";

import { useEffect, useState } from "react";
import styles from "./code-block.module.css";

// Copies the block whose button was pressed, and says so for two seconds. One
// for the whole page: the buttons come in its HTML, and what they copy is the
// text of the page, which is not sent again.
export function CopyCode({ copied }: { copied: string }) {
  const [button, setButton] = useState<HTMLElement>();

  useEffect(() => {
    const copy = async ({ target }: Event) => {
      const pressed = (target as Element).closest<HTMLElement>("[data-copy]");
      if (!pressed) return;
      const code = pressed.parentElement!.querySelector("pre")!;
      try {
        // Without the end of its last line, which would run a command on
        // pasting it in a terminal.
        await navigator.clipboard.writeText(code.textContent.slice(0, -1));
        setButton(pressed);
      } catch {
        // Without permission, the code is left selected: one key copies it.
        getSelection()!.selectAllChildren(code);
      }
    };
    document.addEventListener("click", copy);
    return () => document.removeEventListener("click", copy);
  }, []);

  useEffect(() => {
    if (!button) return;
    button.dataset.copied = "";
    const timer = setTimeout(() => setButton(undefined), 2000);
    return () => {
      clearTimeout(timer);
      delete button.dataset.copied;
    };
  }, [button]);

  return (
    <span role="status" className={styles.said}>
      {button && copied}
    </span>
  );
}
