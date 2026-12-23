"use client";

import type { ComponentProps } from "react";

// A box that a button opens and that takes the focus: a screen reader says its
// name and what describes it, and reads on from there. The browser does it for
// `autofocus`, also without JavaScript. React writes that attribute on the
// server only, so in a page that a link of the site opens this puts it. When
// the focus goes on to something else, the box closes: it could cover it.
export const Popover = (props: ComponentProps<"div">) => (
  <div
    {...props}
    popover="auto"
    role="group"
    tabIndex={-1}
    autoFocus
    ref={(box) => {
      if (box) box.autofocus = true;
    }}
    onBlur={({ currentTarget: box, relatedTarget: next }) => {
      // The browser closes it for a press. Closed before the click, its own
      // button would open it again: a moment later, the press still shows.
      if (next && !box.contains(next))
        setTimeout(() => next.matches(":active") || box.hidePopover());
    }}
  />
);
