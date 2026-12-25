"use client";

import type { KeyboardEvent } from "react";
import { CardList } from "@/components/ui/card";

/** Up and Down walk the main buttons of the rows, so a whole list is cleared from the keyboard. */
export function DeskList({
  id,
  label,
  children,
}: {
  id?: string;
  label: string;
  children: React.ReactNode;
}) {
  function walk(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const actions = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-primary]")];
    if (actions.length === 0) return;
    const at = actions.indexOf(document.activeElement as HTMLButtonElement);
    if (at === -1 && document.activeElement !== event.currentTarget) return;
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    const next = at === -1 ? (step === 1 ? 0 : actions.length - 1) : at + step;
    actions[Math.min(Math.max(next, 0), actions.length - 1)].focus();
  }

  return (
    <CardList
      id={id}
      tabIndex={-1}
      aria-label={label}
      onKeyDown={walk}
      className="@container focus-visible:outline-none"
    >
      {children}
    </CardList>
  );
}
