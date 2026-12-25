import { asc, eq, isNull, sql } from "drizzle-orm";
import { rolesWith } from "@/features/auth/permissions";
import { getDb } from "@/lib/db";
import { recordBefore, recordEvent, rowAsJson } from "@/lib/db/events";
import { teamProfiles, user } from "@/lib/db/schema";
import { inList } from "@/lib/db/schema/columns";
import type { TeamProfile } from "./schemas";

const profile = { line: teamProfiles.line, sinceYear: teamProfiles.sinceYear };

/** Everyone who chose to appear, whoever came first on top. A suspended person is not shown. */
export async function listTeam() {
  const db = await getDb();
  return db
    .select({
      id: user.id,
      name: user.name,
      ...profile,
      current: sql<boolean>`${inList(user.role, rolesWith("shift.take"))}`.mapWith(Boolean),
    })
    .from(teamProfiles)
    .innerJoin(user, eq(user.id, teamProfiles.userId))
    .where(isNull(user.suspendedAt))
    .orderBy(sql`${teamProfiles.sinceYear} IS NULL`, asc(teamProfiles.sinceYear), asc(user.name));
}

export type TeamMember = Awaited<ReturnType<typeof listTeam>>[number];

export async function getTeamProfile(userId: string): Promise<TeamProfile | null> {
  const db = await getDb();
  const [row] = await db
    .select(profile)
    .from(teamProfiles)
    .where(eq(teamProfiles.userId, userId))
    .limit(1);
  return row ?? null;
}

export async function saveTeamProfileRecord(userId: string, data: TeamProfile) {
  const db = await getDb();
  await db.batch([
    db
      .insert(teamProfiles)
      .values({ userId, ...data })
      .onConflictDoUpdate({ target: teamProfiles.userId, set: data }),
    recordEvent(db, {
      actorId: userId,
      kind: "team.shown",
      subjectId: userId,
      detail: { ...data },
    }),
  ]);
}

export async function deleteTeamProfileRecord(userId: string) {
  const db = await getDb();
  const where = eq(teamProfiles.userId, userId);
  await db.batch([
    recordBefore(
      db,
      { actorId: userId, kind: "team.hidden", subjectId: userId },
      { table: teamProfiles, where, detail: rowAsJson(teamProfiles, ["line", "sinceYear"]) },
    ),
    db.delete(teamProfiles).where(where),
  ]);
}
