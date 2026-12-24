import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { recordEdit, recordEvent } from "@/lib/db/events";
import { events, shiftChanges, user, weeklySlots } from "@/lib/db/schema";

// People who have never signed in: somebody registered them, and no password exists for them yet.

const neverSignedIn = eq(user.passwordHash, "");

export async function findUnclaimed(userId: string) {
  const db = await getDb();
  const [person] = await db
    .select({ id: user.id, email: user.email, role: user.role })
    .from(user)
    .where(and(eq(user.id, userId), neverSignedIn))
    .limit(1);
  return person;
}

export async function findByEmail(email: string) {
  const db = await getDb();
  const [found] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  return found;
}

export async function addLibrarianRecord(
  person: { name: string; email: string | null },
  actorId: string,
) {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(user).values({
      id,
      name: person.name,
      email: person.email ?? id,
      passwordHash: "",
      role: "librarian",
      createdAt: new Date(),
    }),
    recordEvent(db, { actorId, kind: "person.added", subjectId: id }),
  ]);
  return id;
}

/** Returns false when the person has signed in meanwhile. */
export async function editUnclaimedRecord(
  userId: string,
  set: { name: string; email: string },
  actorId: string,
) {
  const db = await getDb();
  const where = and(eq(user.id, userId), neverSignedIn);
  const [, rows] = await db.batch([
    recordEdit(
      db,
      { actorId, kind: "person.edited", subjectId: userId },
      { table: user, where, set },
    ),
    db.update(user).set(set).where(where).returning({ id: user.id }),
  ]);
  return rows.length > 0;
}

/** Whether two people have turns of the usual week at the same time. */
export async function turnsCollide(userId: string, otherId: string) {
  const db = await getDb();
  const [row] = await db.all<{ collide: number }>(sql`
    SELECT EXISTS (
      SELECT 1 FROM "weekly_slots" AS "a" INNER JOIN "weekly_slots" AS "b"
        ON "a"."weekday" = "b"."weekday"
          AND "a"."starts_at" < "b"."ends_at" AND "b"."starts_at" < "a"."ends_at"
      WHERE "a"."user_id" = ${userId} AND "b"."user_id" = ${otherId}
        AND "a"."until_day" IS NULL AND "b"."until_day" IS NULL) AS "collide"`);
  return row.collide === 1;
}

/**
 * Gives an account the turns and the role of a person added by name, who then stops existing apart.
 * The log follows them too, since both ids were always the same person. Only turns can be waiting:
 * without an address nobody lent them a book, and without a password they did nothing.
 */
export async function joinAccountRecord(
  person: { id: string; role: (typeof user.$inferSelect)["role"] },
  accountId: string,
  actorId: string,
) {
  const db = await getDb();
  await db.batch([
    recordEdit(
      db,
      { actorId, kind: "person.role", subjectId: accountId },
      {
        table: user,
        where: and(eq(user.id, accountId), eq(user.role, "user")),
        set: { role: person.role },
      },
    ),
    db
      .update(user)
      .set({ role: person.role })
      .where(and(eq(user.id, accountId), eq(user.role, "user"))),
    db.update(weeklySlots).set({ userId: accountId }).where(eq(weeklySlots.userId, person.id)),
    db.update(shiftChanges).set({ userId: accountId }).where(eq(shiftChanges.userId, person.id)),
    db
      .update(events)
      .set({
        subjectId: sql`replace(${events.subjectId}, ${person.id}, ${accountId})`,
        detail: sql`replace(${events.detail}, ${person.id}, ${accountId})`,
      })
      .where(sql`${events.subjectId} = ${person.id} OR instr(${events.detail}, ${person.id}) > 0`),
    db.delete(user).where(and(eq(user.id, person.id), neverSignedIn)),
    recordEvent(db, { actorId, kind: "person.joined", subjectId: accountId }),
  ]);
}
