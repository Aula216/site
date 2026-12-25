import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { AuthUser } from "@/features/auth/core/session";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { listTeam } from "./repository";
import { randomFigure } from "./figure";
import {
  getTeamChoice,
  leaveTeamPageService,
  saveFigureService,
  saveTeamProfileService,
} from "./service";

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const profile = { line: "Abro los martes", sinceYear: 2024 };

let testDb: TestDatabase;

async function person(id: string, role: AuthUser["role"]): Promise<AuthUser> {
  const row = { id, role, name: `Persona ${id}`, email: `${id}@example.com`, emailVerified: true };
  const db = await getDb();
  await db.insert(schema.user).values({ ...row, passwordHash: "hash", createdAt: new Date() });
  return { ...row, suspended: false };
}

async function giveTurn(userId: string) {
  const db = await getDb();
  await db
    .insert(schema.weeklySlots)
    .values({ weekday: 1, startsAt: 600, endsAt: 720, userId, fromDay: 0 });
}

async function change(id: string, values: Partial<typeof schema.user.$inferInsert>) {
  const db = await getDb();
  await db.update(schema.user).set(values).where(eq(schema.user.id, id));
}

beforeAll(async () => {
  testDb = await createTestDatabase();
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

beforeEach(async () => {
  const db = await getDb();
  await db.delete(schema.events);
  await db.delete(schema.weeklySlots);
  await db.delete(schema.user);
});

describe("the page of the team", () => {
  it("shows whoever has a turn, without their surname, until they leave", async () => {
    const ana = await person("ana", "librarian");
    await giveTurn("ana");
    const blank = { line: null, sinceYear: null, figure: null };
    expect(await listTeam()).toEqual([{ id: "ana", name: "Persona A.", ...blank, current: true }]);

    await saveTeamProfileService(ana, profile);
    expect(await listTeam()).toMatchObject([{ id: "ana", ...profile }]);

    await leaveTeamPageService(ana);
    expect(await listTeam()).toEqual([]);
    expect(await getTeamChoice(ana)).toEqual({ ...profile, figure: null, shown: false });
  });

  it("draws the figure a person builds, which does not bring back whoever left", async () => {
    const ana = await person("ana", "librarian");
    await giveTurn("ana");
    const figure = randomFigure();

    await saveFigureService(ana, figure);
    expect(await listTeam()).toMatchObject([{ id: "ana", figure }]);

    await leaveTeamPageService(ana);
    await saveFigureService(ana, null);
    expect(await listTeam()).toEqual([]);
    expect(await getTeamChoice(ana)).toMatchObject({ figure: null, shown: false });
  });

  it("shows staff without turns only once they fill in their profile", async () => {
    const agent = await person("agente", "librarian");
    expect(await listTeam()).toEqual([]);
    expect(await getTeamChoice(agent)).toMatchObject({ shown: false });

    await saveTeamProfileService(agent, profile);
    expect(await listTeam()).toMatchObject([{ id: "agente" }]);
  });

  it("refuses a reader who never opened the room", async () => {
    const reader = await person("lector", "user");
    const refusal = "Solo quienes atienden la sala aparecen en esta página.";

    expect(await getTeamChoice(reader)).toBeNull();
    await expect(saveTeamProfileService(reader, profile)).rejects.toThrow(refusal);
    await expect(saveFigureService(reader, randomFigure())).rejects.toThrow(refusal);
    await expect(leaveTeamPageService(reader)).rejects.toThrow(refusal);
    expect(await listTeam()).toEqual([]);
  });

  it("keeps whoever stopped being staff, as someone from before", async () => {
    const ana = await person("ana", "librarian");
    await giveTurn("ana");
    await change("ana", { role: "user" });

    expect(await listTeam()).toMatchObject([{ id: "ana", current: false }]);
    expect(await getTeamChoice({ ...ana, role: "user" })).toMatchObject({ shown: true });
  });

  it("hides a suspended person", async () => {
    await person("ana", "librarian");
    await giveTurn("ana");
    await change("ana", { suspendedAt: new Date() });

    expect(await listTeam()).toEqual([]);
  });
});
