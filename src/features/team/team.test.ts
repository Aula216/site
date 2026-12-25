import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { AuthUser } from "@/features/auth/core/session";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { listTeam } from "./repository";
import { getTeamChoice, leaveTeamPageService, saveTeamProfileService } from "./service";

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const profile = { line: "Abro los martes", sinceYear: 2024 };

let testDb: TestDatabase;

async function person(id: string, role: AuthUser["role"]): Promise<AuthUser> {
  const row = { id, role, name: `Persona ${id}`, email: `${id}@example.com`, emailVerified: true };
  const db = await getDb();
  await db.insert(schema.user).values({ ...row, passwordHash: "hash", createdAt: new Date() });
  return { ...row, suspended: false };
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
  await db.delete(schema.user);
});

describe("the page of the team", () => {
  it("shows only who chose to be on it, until they leave", async () => {
    const ana = await person("ana", "librarian");
    await person("beto", "librarian");
    expect(await listTeam()).toEqual([]);

    await saveTeamProfileService(ana, profile);
    expect(await listTeam()).toEqual([
      { id: "ana", name: "Persona ana", ...profile, current: true },
    ]);

    await leaveTeamPageService(ana.id);
    expect(await listTeam()).toEqual([]);
  });

  it("refuses a reader who never opened the room", async () => {
    const reader = await person("lector", "user");

    expect(await getTeamChoice(reader)).toEqual({ profile: null, eligible: false });
    await expect(saveTeamProfileService(reader, profile)).rejects.toThrow(
      "Esta página es de quienes abren la sala.",
    );
    expect(await listTeam()).toEqual([]);
  });

  it("keeps whoever stopped being staff, as someone from before", async () => {
    const ana = await person("ana", "librarian");
    await saveTeamProfileService(ana, profile);
    await change("ana", { role: "user" });

    expect(await listTeam()).toMatchObject([{ id: "ana", current: false }]);
    expect((await getTeamChoice({ ...ana, role: "user" })).eligible).toBe(true);
  });

  it("hides a suspended person", async () => {
    const ana = await person("ana", "librarian");
    await saveTeamProfileService(ana, profile);
    await change("ana", { suspendedAt: new Date() });

    expect(await listTeam()).toEqual([]);
  });
});
