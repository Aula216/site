"use client";

import * as React from "react";
import { Input } from "./field";

/**
 * The first field of a page with one task. It takes focus when it appears, except on a touch
 * screen, where focus opens the keyboard over the page before the person has read it.
 */
export function LandingInput(props: Omit<React.ComponentProps<"input">, "ref" | "autoFocus">) {
  const input = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    // Someone who already moved to another control keeps it.
    if (document.activeElement !== document.body) return;
    if (matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, []);

  return <Input ref={input} {...props} />;
}
