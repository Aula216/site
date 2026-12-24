import type { Contact, RecoveryCase } from "./types";

/** One thing that happened to a loan since the book left the room. */
export type CaseEvent = { id: string; at: Date } & (
  | { kind: "contact"; contact: Contact }
  /** The emails the site sent with nothing else in between. The date is that of the last one. */
  | { kind: "email"; count: number }
  | { kind: "due" }
  | { kind: "lent"; by: string }
);

/** Joins each run of emails into one event, so they do not bury what people did. */
function joinEmails(events: CaseEvent[]) {
  const joined: CaseEvent[] = [];
  for (const event of events) {
    const newer = joined.at(-1);
    if (event.kind === "email" && newer?.kind === "email") {
      joined[joined.length - 1] = { ...newer, count: newer.count + event.count };
    } else {
      joined.push(event);
    }
  }
  return joined;
}

/** The whole story of a case, the newest first. */
export function caseTimeline({
  contacts,
  emailedAt,
  dueAt,
  lentAt,
  lentBy,
}: Pick<RecoveryCase, "contacts" | "emailedAt" | "dueAt" | "lentAt" | "lentBy">): CaseEvent[] {
  const events: CaseEvent[] = [
    ...contacts.map((contact) => ({
      id: contact.id,
      at: contact.at,
      kind: "contact" as const,
      contact,
    })),
    ...emailedAt.map((at) => ({
      id: `email-${at.getTime()}`,
      at,
      kind: "email" as const,
      count: 1,
    })),
    { id: "due", at: dueAt, kind: "due" },
    { id: "lent", at: lentAt, kind: "lent", by: lentBy },
  ];
  return joinEmails(events.toSorted((a, b) => b.at.getTime() - a.at.getTime()));
}
