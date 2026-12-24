"use client";

import { useEffect, useRef } from "react";

/**
 * The title of a staff page. It takes the focus when a change removes the control that had it, such
 * as the row of a turn that was just ended. A keyboard would otherwise start over at the top.
 */
export function StaffHeading({ children }: { children: React.ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const page = heading.current?.closest("main");
    if (!page) return;
    let last: Element | null = null;

    const remember = (event: FocusEvent) => {
      last = event.target as Element;
    };
    const recover = () => {
      if (!last || last.isConnected || document.activeElement !== document.body) return;
      last = null;
      heading.current?.focus({ preventScroll: true });
    };

    const removals = new MutationObserver(recover);
    page.addEventListener("focusin", remember);
    // A dialog closes outside the page, sometimes after the row that opened it is gone.
    removals.observe(document.body, { childList: true, subtree: true });
    return () => {
      page.removeEventListener("focusin", remember);
      removals.disconnect();
    };
  }, []);

  return (
    <h1 ref={heading} tabIndex={-1} className="min-w-0 text-xl font-semibold">
      {children}
    </h1>
  );
}
