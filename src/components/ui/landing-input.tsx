"use client";

import * as React from "react";
import { Input } from "./field";

/**
 * Focuses the first field of a page with one task. Not on a touch screen, where focus opens the
 * keyboard over the page before the person has read it.
 */
export function useLandingFocus(input: React.RefObject<HTMLInputElement | null>, enabled = true) {
  React.useEffect(() => {
    // Someone who already moved to another control keeps it.
    if (!enabled || document.activeElement !== document.body) return;
    if (matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, [input, enabled]);
}

export function LandingInput(props: Omit<React.ComponentProps<"input">, "ref" | "autoFocus">) {
  const input = React.useRef<HTMLInputElement>(null);
  useLandingFocus(input);

  return <Input ref={input} {...props} />;
}
