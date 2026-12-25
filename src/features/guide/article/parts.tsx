import { cache } from "react";
import { getLoanRules } from "@/features/loans/repository/rules";
import { DayPractice, DeskPractice, RequestPractice, RoomPractice } from "./try-it";

// What the text of a page is written with, besides Markdown.

const readRules = cache(getLoanRules);

const days = (count: number) => (count === 1 ? "1 día" : `${count} días`);

/** How long a loan lasts today, so the guide never contradicts the desk. */
export async function LoanDays() {
  return days((await readRules()).loanDays);
}

/** How long a book that was set aside waits for its reader. */
export async function HoldDays() {
  const { holdDays } = await readRules();
  return `${days(holdDays)} de atención`;
}

/** The text inside shows only while loans can be renewed. */
export async function IfRenewable({ children }: { children: React.ReactNode }) {
  return (await readRules()).renewable ? children : null;
}

const PRACTICES = {
  room: RoomPractice,
  desk: DeskPractice,
  request: RequestPractice,
  day: DayPractice,
};

/** A piece of the panel to try without leaving the page. */
export async function TryIt({ what }: { what: keyof typeof PRACTICES }) {
  const { loanDays, holdDays } = await readRules();
  const Practice = PRACTICES[what];
  return <Practice now={Date.now()} rules={{ loanDays, holdDays }} />;
}

/** What to do in each case. */
export function Cases({ children }: { children: React.ReactNode }) {
  return <dl className="divide-y border-y">{children}</dl>;
}

export function Case({ when, children }: { when: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-1 py-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
      <dt className="font-semibold">{when}</dt>
      <dd className="grid gap-2 text-muted-foreground [&_strong]:text-foreground [&_a]:text-foreground">
        {children}
      </dd>
    </div>
  );
}

/** What costs a book or a reader when it is forgotten. */
export function Careful({ children }: { children: React.ReactNode }) {
  return (
    <div role="note" className="rounded-lg bg-warning-soft px-4 py-3">
      {children}
    </div>
  );
}
