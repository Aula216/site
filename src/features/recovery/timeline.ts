import type { Contact, RecoveryCase } from "./types";

/** One thing that happened to a loan since the book left the room. */
export type CaseEvent = { id: string; at: Date } & (
  | { kind: "contact"; contact: Contact }
  | { kind: "email" }
  | { kind: "due" }
  | { kind: "lent"; by: string }
);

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
    ...emailedAt.map((at, index) => ({ id: `email-${index}`, at, kind: "email" as const })),
    { id: "due", at: dueAt, kind: "due" },
    { id: "lent", at: lentAt, kind: "lent", by: lentBy },
  ];
  return events.toSorted((a, b) => b.at.getTime() - a.at.getTime());
}
