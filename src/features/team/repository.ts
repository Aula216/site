import { and, asc, eq, exists, isNull, or, sql, type SQL } from "drizzle-orm";
import { rolesWith } from "@/features/auth/permissions";
import { getDb, type Database } from "@/lib/db";
import { recordEvent } from "@/lib/db/events";
import { attendance, shiftChanges, teamProfiles, user, weeklySlots } from "@/lib/db/schema";
import { inList } from "@/lib/db/schema/columns";
import type { Figure } from "@/lib/db/schema/figure";
import { publicName } from "@/lib/person-name";
import type { TeamProfile } from "./schemas";

/** Tables where a row says that the person opens the room, or did. */
const TURNS = [weeklySlots, shiftChanges, attendance];

const hasTurns = (db: Database) =>
  or(
    ...TURNS.map((turns) =>
      exists(
        db
          .select({ one: sql`1` })
          .from(turns)
          .where(eq(turns.userId, user.id)),
      ),
    ),
  ) as SQL;

/** Turns are enough to appear. Somebody without any appears once they fill in their profile. */
const isShown = (db: Database) =>
  sql<boolean>`coalesce(NOT ${teamProfiles.hidden}, ${hasTurns(db)})`.mapWith(Boolean);

/** Who opens the room, whoever came first on top. A suspended person is not shown. */
export async function listTeam() {
  const db = await getDb();
  const people = await db
    .select({
      id: user.id,
      name: user.name,
      line: teamProfiles.line,
      sinceYear: teamProfiles.sinceYear,
      figure: teamProfiles.figure,
      current: sql<boolean>`${inList(user.role, rolesWith("shift.take"))}`.mapWith(Boolean),
    })
    .from(user)
    .leftJoin(teamProfiles, eq(teamProfiles.userId, user.id))
    .where(and(isNull(user.suspendedAt), isShown(db)))
    .orderBy(sql`${teamProfiles.sinceYear} IS NULL`, asc(teamProfiles.sinceYear), asc(user.name));
  return people.map((person) => ({ ...person, name: publicName(person.name) }));
}

export type TeamMember = Awaited<ReturnType<typeof listTeam>>[number];

export async function getTeamEntry(userId: string) {
  const db = await getDb();
  const [entry] = await db
    .select({
      line: teamProfiles.line,
      sinceYear: teamProfiles.sinceYear,
      figure: teamProfiles.figure,
      shown: isShown(db),
      /** Whether the page has, or had, something to say about them. */
      known: sql<boolean>`(${teamProfiles.userId} IS NOT NULL OR ${hasTurns(db)})`.mapWith(Boolean),
    })
    .from(user)
    .leftJoin(teamProfiles, eq(teamProfiles.userId, user.id))
    .where(eq(user.id, userId))
    .limit(1);
  return entry;
}

export async function saveTeamProfileRecord(userId: string, profile: TeamProfile) {
  const db = await getDb();
  const row = { ...profile, hidden: false };
  await db.batch([
    db
      .insert(teamProfiles)
      .values({ userId, ...row })
      .onConflictDoUpdate({ target: teamProfiles.userId, set: row }),
    recordEvent(db, {
      actorId: userId,
      kind: "team.shown",
      subjectId: userId,
      detail: { ...profile },
    }),
  ]);
}

/** The figure alone changes, so whoever left the page stays off it. */
export async function saveFigureRecord(userId: string, figure: Figure | null) {
  const db = await getDb();
  await db.batch([
    db
      .insert(teamProfiles)
      .values({ userId, figure })
      .onConflictDoUpdate({ target: teamProfiles.userId, set: { figure } }),
    recordEvent(db, { actorId: userId, kind: "team.figure", subjectId: userId }),
  ]);
}

/** What they wrote stays, so coming back needs no typing. */
export async function hideTeamProfileRecord(userId: string) {
  const db = await getDb();
  await db.batch([
    db
      .insert(teamProfiles)
      .values({ userId, hidden: true })
      .onConflictDoUpdate({ target: teamProfiles.userId, set: { hidden: true } }),
    recordEvent(db, { actorId: userId, kind: "team.hidden", subjectId: userId }),
  ]);
}
