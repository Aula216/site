import { and, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { recordEvent } from "@/lib/db/events";
import { bookWatches, chatAccounts, chatCodes, notices, user } from "@/lib/db/schema";
import { rolesWith, type Permission } from "@/features/auth/permissions";
import { authUserColumns, type AuthUser } from "@/features/auth/core/session";

export async function getUserByAddress(address: string): Promise<AuthUser | undefined> {
  const db = await getDb();
  const [row] = await db
    .select(authUserColumns)
    .from(chatAccounts)
    .innerJoin(user, eq(user.id, chatAccounts.userId))
    .where(eq(chatAccounts.address, address))
    .limit(1);
  return row;
}

export async function getAddressOf(userId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ address: chatAccounts.address })
    .from(chatAccounts)
    .where(eq(chatAccounts.userId, userId))
    .limit(1);
  return row?.address ?? null;
}

export async function listAddresses(userIds: string[]) {
  if (userIds.length === 0) return new Map<string, string>();
  const db = await getDb();
  const rows = await db
    .select({ userId: chatAccounts.userId, address: chatAccounts.address })
    .from(chatAccounts)
    .where(inArray(chatAccounts.userId, userIds));
  return new Map(rows.map((row) => [row.userId, row.address]));
}

/** The linked accounts of the people who have a permission. */
export async function listAddressesWith(permission: Permission) {
  const db = await getDb();
  return db
    .select({ userId: chatAccounts.userId, address: chatAccounts.address })
    .from(chatAccounts)
    .innerJoin(user, eq(user.id, chatAccounts.userId))
    .where(and(inArray(user.role, [...rolesWith(permission)]), isNull(user.suspendedAt)));
}

export async function saveCode(userId: string, code: string, expiresAt: Date) {
  const db = await getDb();
  await db
    .insert(chatCodes)
    .values({ userId, code, expiresAt })
    .onConflictDoUpdate({ target: chatCodes.userId, set: { code, expiresAt } });
}

/**
 * Gives the address to the account that asked for the code, and spends the code. Whatever the
 * address or the account was linked to before is replaced. Returns false for a code that is wrong,
 * spent or expired.
 */
export async function linkRecord(address: string, code: string, now: Date) {
  const db = await getDb();
  const [owner] = await db
    .select({ userId: chatCodes.userId })
    .from(chatCodes)
    .where(and(eq(chatCodes.code, code), gt(chatCodes.expiresAt, now)))
    .limit(1);
  if (!owner) return false;
  const valid = sql`"chat_codes"."code" = ${code} AND "chat_codes"."expires_at" > ${now.getTime()}`;
  const [, linked] = await db.batch([
    db
      .delete(chatAccounts)
      .where(
        and(
          or(eq(chatAccounts.address, address), eq(chatAccounts.userId, owner.userId)),
          sql`EXISTS (SELECT 1 FROM "chat_codes" WHERE ${valid})`,
        ),
      ),
    db
      .insert(chatAccounts)
      .select(
        sql`SELECT ${address}, "chat_codes"."user_id", ${now.getTime()} FROM "chat_codes" WHERE ${valid}`,
      )
      .returning({ address: chatAccounts.address }),
    recordEvent(db, { actorId: owner.userId, kind: "chat.linked", subjectId: owner.userId }),
    db.delete(chatCodes).where(eq(chatCodes.code, code)),
  ]);
  return linked.length > 0;
}

export async function unlinkRecord(userId: string) {
  const db = await getDb();
  await db.batch([
    db.delete(chatAccounts).where(eq(chatAccounts.userId, userId)),
    recordEvent(db, { actorId: userId, kind: "chat.unlinked", subjectId: userId }),
  ]);
}

/** Which of the keys the bot has delivered. */
export async function listSent(keys: string[]) {
  if (keys.length === 0) return new Set<string>();
  const db = await getDb();
  const rows = await db
    .select({ key: notices.key })
    .from(notices)
    .where(inArray(notices.key, keys));
  return new Set(rows.map(({ key }) => key));
}

/** Records that the bot said it. A book somebody waited for is then no longer waited for. */
export async function markSent(key: string) {
  const db = await getDb();
  await db.batch([
    db.insert(notices).values({ key }).onConflictDoNothing(),
    db.delete(bookWatches).where(sql`'watch:' || ${bookWatches.id} = ${key}`),
  ]);
}

export async function addWatch(userId: string, bookId: string) {
  const db = await getDb();
  await db.insert(bookWatches).values({ userId, bookId }).onConflictDoNothing();
}
