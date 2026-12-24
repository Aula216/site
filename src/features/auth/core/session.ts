import { cookies } from "next/headers";
import { cache } from "react";
import { and, count, eq, gt, ne, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  passwordResetSession as resetTable,
  session as sessionTable,
  user as userTable,
} from "@/lib/db/schema";
import { hashPassword } from "./password";
import { generateSessionToken, SESSION_COOKIE, sessionExpiry, sessionId } from "./session-token";
import type { Role } from "@/lib/db/schema";
import { Ok, Err, type Result } from "@/lib/result";

export interface Session {
  id: string;
  userId: string;
  expiresAt: Date;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: Role;
  suspended: boolean;
}

export const authUserColumns = {
  id: userTable.id,
  email: userTable.email,
  name: userTable.name,
  emailVerified: userTable.emailVerified,
  role: userTable.role,
  suspended: sql<boolean>`${userTable.suspendedAt} IS NOT NULL`.mapWith(Boolean),
};

export type SessionValidationResult =
  | { session: Session; user: AuthUser }
  | { session: null; user: null };

export async function createSession(token: string, userId: string): Promise<Session> {
  const db = await getDb();
  const id = sessionId(token);
  const expiresAt = sessionExpiry();
  await db.insert(sessionTable).values({ id, userId, expiresAt });
  return { id, userId, expiresAt };
}

/** Signs the person in on this browser. */
export async function startSession(userId: string): Promise<void> {
  const token = generateSessionToken();
  const session = await createSession(token, userId);
  await setSessionTokenCookie(token, session.expiresAt);
}

async function validateSessionToken(token: string): Promise<SessionValidationResult> {
  const db = await getDb();
  const id = sessionId(token);

  const rows = await db
    .select({
      session: {
        id: sessionTable.id,
        userId: sessionTable.userId,
        expiresAt: sessionTable.expiresAt,
      },
      user: authUserColumns,
    })
    .from(sessionTable)
    .innerJoin(userTable, eq(sessionTable.userId, userTable.id))
    .where(eq(sessionTable.id, id))
    .limit(1);

  if (rows.length === 0) return { session: null, user: null };

  const { session: sess, user } = rows[0];

  if (Date.now() >= sess.expiresAt.getTime()) {
    await db.delete(sessionTable).where(eq(sessionTable.id, id));
    return { session: null, user: null };
  }

  if (Date.now() >= sess.expiresAt.getTime() - 15 * 24 * 60 * 60 * 1000) {
    sess.expiresAt = sessionExpiry();
    await db.update(sessionTable).set({ expiresAt: sess.expiresAt }).where(eq(sessionTable.id, id));
  }

  return { session: sess, user };
}

export const getCurrentSession = cache(async (): Promise<SessionValidationResult> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value ?? null;
  if (token === null) return { session: null, user: null };
  return validateSessionToken(token);
});

export async function invalidateSession(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(sessionTable).where(eq(sessionTable.id, id));
}

const othersOf = (session: Session) =>
  and(eq(sessionTable.userId, session.userId), ne(sessionTable.id, session.id));

export async function countOtherSessions(session: Session): Promise<number> {
  const db = await getDb();
  const [row] = await db
    .select({ open: count() })
    .from(sessionTable)
    .where(and(othersOf(session), gt(sessionTable.expiresAt, new Date())));
  return row?.open ?? 0;
}

export async function invalidateOtherSessions(session: Session): Promise<void> {
  const db = await getDb();
  await db.delete(sessionTable).where(othersOf(session));
}

async function setSessionTokenCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
  });
}

export async function deleteSessionTokenCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
  });
}

export async function getUserFromEmail(
  email: string,
): Promise<Result<AuthUser & { passwordHash: string }, "not_found">> {
  const db = await getDb();
  const [found] = await db
    .select({ ...authUserColumns, passwordHash: userTable.passwordHash })
    .from(userTable)
    .where(eq(userTable.email, email))
    .limit(1);
  return found ? Ok(found) : Err("not_found");
}

export async function createUser(email: string, name: string, password: string): Promise<AuthUser> {
  const db = await getDb();
  const passwordHash = await hashPassword(password);
  const id = crypto.randomUUID();
  const [u] = await db
    .insert(userTable)
    .values({ id, email, passwordHash, name, emailVerified: false, createdAt: new Date() })
    .returning(authUserColumns);
  return u;
}

/**
 * Signs the user out everywhere, since whoever held the old password may hold a session, and ends
 * their reset sessions, so a used code cannot set another password. One batch, so none of the
 * three happens without the others. `kept` is the session that made the change from inside the
 * account, and it stays. A person without one typed a code from their email, which also proves the
 * address: someone registered at the desk gets their account this way.
 */
export async function updateUserPassword(
  userId: string,
  password: string,
  kept?: Session,
): Promise<void> {
  const db = await getDb();
  const passwordHash = await hashPassword(password);
  await db.batch([
    db.update(userTable).set({ passwordHash, emailVerified: true }).where(eq(userTable.id, userId)),
    db.delete(sessionTable).where(kept ? othersOf(kept) : eq(sessionTable.userId, userId)),
    db.delete(resetTable).where(eq(resetTable.userId, userId)),
  ]);
}
