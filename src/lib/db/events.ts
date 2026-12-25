import { getTableColumns, getTableName, sql, type SQL } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import type { Database } from "@/lib/db";
import { outer } from "@/lib/db/qualified";
import { events } from "@/lib/db/schema";

export type EventKind =
  | "person.role"
  | "person.suspended"
  | "person.restored"
  | "person.registered"
  | "person.added"
  | "person.edited"
  | "person.joined"
  | "chat.linked"
  | "chat.unlinked"
  | "team.shown"
  | "team.hidden"
  | "team.figure"
  | "book.added"
  | "book.edited"
  | "book.archived"
  | "book.deleted"
  | "book.joined"
  | "photo.added"
  | "photo.removed"
  | "photo.cover"
  | "copy.added"
  | "copy.edited"
  | "copy.deleted"
  | "copy.found"
  | "copy.missing"
  | "check.started"
  | "check.finished"
  | "location.added"
  | "location.edited"
  | "donor.added"
  | "donor.edited"
  | "request.set_aside"
  | "request.refused"
  | "loan.lent"
  | "loan.returned"
  | "loan.reopened"
  | "loan.renewed"
  | "loan.followed"
  | "loan.contacted"
  | "loan.extended"
  | "loan.lost"
  | "loan.written_off"
  | "rules.edited"
  | "bot.key"
  | "bot.disconnected"
  | "bot.phone"
  | "bot.groups"
  | "week.added"
  | "week.ended"
  | "shift.changed"
  | "term.added"
  | "term.edited"
  | "term.removed"
  | "closure.added"
  | "closure.removed"
  | "group.booked"
  | "group.cancelled"
  | "room.arrived"
  | "room.left"
  | "attendance.corrected";

interface Event {
  actorId: string | null;
  kind: EventKind;
  /** A column when one statement changes many rows, so each row leaves its own event. */
  subjectId: string | SQL;
}

type Value = string | number | boolean | null;

/** The values are in the order of the table's columns, and a null id takes the next number. */
const insertEvent = (db: Database, event: Event, detail: SQL | string | null, source: SQL) =>
  db.insert(events).select(sql`
    SELECT NULL, cast(unixepoch('subsec') * 1000 as integer), ${event.actorId}, ${event.kind},
      ${event.subjectId}, ${detail} ${source}`);

/**
 * Logs the change made by the statement just before it in the same batch. `changes()` counts the rows
 * that statement touched, so a change that was refused leaves no event.
 */
export const recordEvent = (
  db: Database,
  { detail, ...event }: Event & { detail?: Record<string, Value> },
) => insertEvent(db, event, detail ? JSON.stringify(detail) : null, sql`WHERE changes() > 0`);

/**
 * Logs a change from the row it is about to touch. It goes just before the change in the same batch
 * and has the same `where`, so it is written only when the change is made.
 */
export const recordBefore = (
  db: Database,
  event: Event,
  { table, where, detail }: { table: SQLiteTable; where: SQL | undefined; detail?: SQL },
) =>
  insertEvent(
    db,
    event,
    detail ?? null,
    sql`FROM ${sql.identifier(getTableName(table))} WHERE ${where}`,
  );

type ColumnKey<T extends SQLiteTable> = keyof T["_"]["columns"] & string;

/** `json_object` of columns, each under its name in the code. */
export function rowAsJson<T extends SQLiteTable>(table: T, keys: readonly ColumnKey<T>[]) {
  const columns: Record<string, { name: string }> = getTableColumns(table);
  const pairs = keys.map(
    (key) => sql`${sql.raw(`'${key}'`)}, ${outer(getTableName(table), columns[key].name)}`,
  );
  return sql`json_object(${sql.join(pairs, sql`, `)})`;
}

/**
 * Logs an edit as `{ field: [before, after] }` with the fields that differ. An edit that changes
 * nothing leaves no event. It goes before the edit, like `recordBefore`.
 */
export function recordEdit<T extends SQLiteTable>(
  db: Database,
  event: Event,
  {
    table,
    where,
    set,
  }: { table: T; where: SQL | undefined; set: Partial<Record<ColumnKey<T>, Value>> },
) {
  const changed = sql`(
    SELECT json_group_object("old"."key", json_array("old"."value", "new"."value"))
    FROM json_each(${rowAsJson(table, Object.keys(set) as ColumnKey<T>[])}) AS "old"
      INNER JOIN json_each(${JSON.stringify(set)}) AS "new" ON "new"."key" = "old"."key"
    WHERE "old"."value" IS NOT "new"."value")`;
  return recordBefore(db, event, {
    table,
    where: sql`${where} AND ${changed} <> '{}'`,
    detail: changed,
  });
}
