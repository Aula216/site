import { sql } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { events } from "@/lib/db/schema";

type EventKind =
  | "person.role"
  | "person.suspended"
  | "person.restored"
  | "person.registered"
  | "chat.linked"
  | "chat.unlinked"
  | "book.archived"
  | "book.deleted"
  | "request.set_aside"
  | "request.refused"
  | "loan.lent"
  | "loan.returned"
  | "loan.reopened"
  | "loan.renewed"
  | "loan.followed"
  | "loan.extended"
  | "loan.lost"
  | "loan.written_off"
  | "copy.found"
  | "week.added"
  | "week.ended"
  | "shift.changed"
  | "closure.added"
  | "closure.removed"
  | "room.arrived"
  | "room.left"
  | "attendance.corrected";

/**
 * Logs the change made by the statement just before it in the same batch. `changes()` counts the rows
 * that statement touched, so a change that was refused leaves no event. The values are in the order
 * of the table's columns, and a null id takes the next number.
 */
export const recordEvent = (
  db: Database,
  event: { actorId: string | null; kind: EventKind; subjectId: string; detail?: string | null },
) =>
  db.insert(events).select(sql`
    SELECT NULL, cast(unixepoch('subsec') * 1000 as integer), ${event.actorId}, ${event.kind},
      ${event.subjectId}, ${event.detail ?? null}
    WHERE changes() > 0`);
