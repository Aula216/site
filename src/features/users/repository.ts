import { and, desc, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import { normalizeSearch } from "@/lib/search-text";
import { getDb } from "@/lib/db";
import { holdsName, holdsText } from "@/lib/db/text";
import { recordEdit, recordEvent } from "@/lib/db/events";
import { user, type Role } from "@/lib/db/schema";

const hasAddress = sql`instr(${user.email}, '@') > 0`;

/** Every `user` column except the password hash. Select this, never the whole table, for data that reaches the browser. */
const publicUserColumns = {
  id: user.id,
  /** Null for a person added by name alone. */
  email: sql<string | null>`CASE WHEN ${hasAddress} THEN ${user.email} END`,
  /** Whether they have set a password, so the account is theirs. */
  claimed: sql<boolean>`${user.passwordHash} <> ''`.mapWith(Boolean),
  name: user.name,
  emailVerified: user.emailVerified,
  role: user.role,
  suspendedAt: user.suspendedAt,
  createdAt: user.createdAt,
};

/** Holds unless the row is the last admin who can sign in, however many changes arrive at once. */
const anotherAdminRemains = sql`("user"."role" <> 'admin' OR "user"."suspended_at" IS NOT NULL OR EXISTS (
  SELECT 1 FROM "user" AS "other"
  WHERE "other"."role" = 'admin' AND "other"."suspended_at" IS NULL
    AND "other"."password_hash" <> '' AND "other"."id" <> "user"."id"))`;

export async function listUsers() {
  const db = await getDb();
  return db.select(publicUserColumns).from(user).orderBy(desc(user.createdAt));
}

const PEOPLE_FOUND = 6;

export async function searchPeople(query: string) {
  const db = await getDb();
  const text = normalizeSearch(query);
  return db
    .select({ name: user.name, email: user.email })
    .from(user)
    .where(and(hasAddress, or(holdsName(user.name, text), holdsText(user.email, text))))
    .orderBy(user.name)
    .limit(PEOPLE_FOUND);
}

export async function userExists(userId: string) {
  const db = await getDb();
  const [row] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1);
  return row !== undefined;
}

export async function updateUserName(userId: string, name?: string) {
  const db = await getDb();
  if (!name) {
    const [currentUser] = await db
      .select(publicUserColumns)
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);
    return currentUser;
  }
  const [updatedUser] = await db
    .update(user)
    .set({ name })
    .where(eq(user.id, userId))
    .returning(publicUserColumns);
  return updatedUser;
}

export async function setUserRole(actorId: string, userId: string, newRole: Role) {
  const db = await getDb();
  const where = and(eq(user.id, userId), newRole === "admin" ? undefined : anotherAdminRemains);
  const [, rows] = await db.batch([
    recordEdit(
      db,
      { actorId, kind: "person.role", subjectId: userId },
      { table: user, where, set: { role: newRole } },
    ),
    db.update(user).set({ role: newRole }).where(where).returning({ id: user.id }),
  ]);
  return rows.length > 0;
}

/** Returns false when nothing changed, which includes a person already in the state asked for. */
export async function setUserSuspended(actorId: string, userId: string, suspended: boolean) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(user)
      .set({ suspendedAt: suspended ? new Date() : null })
      .where(
        and(
          eq(user.id, userId),
          suspended
            ? and(isNull(user.suspendedAt), anotherAdminRemains)
            : isNotNull(user.suspendedAt),
        ),
      )
      .returning({ id: user.id }),
    recordEvent(db, {
      actorId,
      kind: suspended ? "person.suspended" : "person.restored",
      subjectId: userId,
    }),
  ]);
  return rows.length > 0;
}
