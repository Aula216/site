import { eq, isNotNull, or, sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { getDb } from "@/lib/db";
import {
  attendance,
  loans,
  onboarding,
  shiftChanges,
  teamProfiles,
  user,
  weeklySlots,
} from "@/lib/db/schema";

/** Marks that the person saw the welcome. Whoever opens it again keeps their first date. */
export async function welcomeRecord(userId: string) {
  const db = await getDb();
  await db.insert(onboarding).values({ userId }).onConflictDoNothing();
}

export async function hideStepsRecord(userId: string) {
  const db = await getDb();
  const stepsHiddenAt = new Date();
  await db
    .insert(onboarding)
    .values({ userId, stepsHiddenAt })
    .onConflictDoUpdate({ target: onboarding.userId, set: { stepsHiddenAt } });
}

const flag = (condition: SQL | undefined) => sql<boolean>`${condition}`.mapWith(Boolean);

/** Whether some row of a table names, in this column, the person that the query is about. */
const isNamedIn = (column: SQLiteColumn) =>
  sql`EXISTS (SELECT 1 FROM ${column.table} WHERE ${column} = ${user.id})`;

/** What the person already did, read from what the site keeps of its own work. */
export async function getOnboardingRecord(userId: string) {
  const db = await getDb();
  const [row] = await db
    .select({
      welcomed: flag(isNotNull(onboarding.userId)),
      stepsHidden: flag(isNotNull(onboarding.stepsHiddenAt)),
      figure: flag(isNotNull(teamProfiles.figure)),
      shift: flag(or(isNamedIn(weeklySlots.userId), isNamedIn(shiftChanges.userId))),
      opened: flag(isNamedIn(attendance.userId)),
      lent: flag(isNamedIn(loans.lentBy)),
    })
    .from(user)
    .leftJoin(onboarding, eq(onboarding.userId, user.id))
    .leftJoin(teamProfiles, eq(teamProfiles.userId, user.id))
    .where(eq(user.id, userId))
    .limit(1);
  return row;
}

export type Onboarding = Awaited<ReturnType<typeof getOnboardingRecord>>;
