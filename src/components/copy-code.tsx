"use client";

import { useEffect, useState } from "react";
import styles from "./code-block.module.css";

// Copies the block whose button was pressed, and says so for two seconds. One
// for the whole page: the buttons come in its HTML, and what they copy is the
// text of the page, which is not sent again.
export function CopyCode({ copied }: { copied: string }) {
  const [said, setSaid] = useState(false);

  useEffect(() => {
    let pressed: HTMLElement | undefined;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      delete pressed?.dataset.copied;
      setSaid(false);
    };
    const copy = async ({ target }: Event) => {
      const button = (target as Element).closest<HTMLElement>("[data-copy]");
      if (!button) return;
      const code = button.parentElement!.querySelector("pre")!;
      try {
        // Without the end of its last line, which would run a command on
        // pasting it in a terminal.
        await navigator.clipboard.writeText(code.textContent.slice(0, -1));
        reset();
        pressed = button;
        button.dataset.copied = "";
        setSaid(true);
        timer = setTimeout(reset, 2000);
      } catch {
        // Without permission, the code is left selected: one key copies it.
        getSelection()!.selectAllChildren(code);
      }
    };
    document.addEventListener("click", copy);
    return () => {
      document.removeEventListener("click", copy);
      clearTimeout(timer);
    };
  }, []);

  return (
    <span role="status" className={styles.said}>
      {said && copied}
    </span>
  );
}
