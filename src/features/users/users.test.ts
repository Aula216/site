import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook } from "@/testing/fixtures";
import * as schema from "@/lib/db/schema";
import { listWaitingRequests } from "@/features/loans/repository/requests";
import { listUsers, searchPeople } from "./repository";
import {
  setUserSuspendedService,
  updateUserProfileService,
  updateUserRoleService,
} from "./service";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    ["admin", "reader"].map((id) => ({
      id,
      email: `${id}@x.test`,
      name: id,
      passwordHash: `hash-of-${id}`,
      role: id === "admin" ? ("admin" as const) : ("user" as const),
      createdAt: new Date(),
    })),
  );
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

async function roleOf(id: string) {
  const [row] = await testDb.query<{ role: string }>("SELECT role FROM user WHERE id = ?", id);
  return row.role;
}

describe("changing roles", () => {
  it("changes another user's role", async () => {
    await updateUserRoleService("admin", "reader", "librarian");
    expect(await roleOf("reader")).toBe("librarian");
  });

  it("refuses to change the caller's own role", async () => {
    await expect(updateUserRoleService("admin", "admin", "user")).rejects.toThrow(
      "No puedes cambiar tu propio rol.",
    );
    expect(await roleOf("admin")).toBe("admin");
  });

  it("reports a user that does not exist instead of succeeding", async () => {
    await expect(updateUserRoleService("admin", "nobody", "user")).rejects.toThrow(
      "Usuario no encontrado.",
    );
  });

  it("suspends a person, keeps their role, and logs each change once with who made it", async () => {
    await setUserSuspendedService("admin", "reader", true);
    await expect(setUserSuspendedService("admin", "reader", true)).rejects.toThrow("suspendida");
    expect(await roleOf("reader")).toBe("librarian");
    await setUserSuspendedService("admin", "reader", false);

    expect(
      await testDb.query("SELECT actor_id, kind, detail FROM events WHERE subject_id = 'reader'"),
    ).toEqual([
      { actor_id: "admin", kind: "person.role", detail: '{"role":["user","librarian"]}' },
      { actor_id: "admin", kind: "person.suspended", detail: null },
      { actor_id: "admin", kind: "person.restored", detail: null },
    ]);
  });

  it("keeps one admin when two admins demote each other at once", async () => {
    await updateUserRoleService("admin", "reader", "admin");
    const outcomes = await Promise.allSettled([
      updateUserRoleService("admin", "reader", "user"),
      updateUserRoleService("reader", "admin", "user"),
    ]);

    expect(outcomes.filter(({ status }) => status === "rejected")).toHaveLength(1);
    expect(await testDb.query("SELECT id FROM user WHERE role = 'admin'")).toHaveLength(1);
  });
});

describe("what staff can read about users", () => {
  it("never includes a password hash in the user list", async () => {
    const users = await listUsers();
    expect(users).toHaveLength(2);
    expect(JSON.stringify(users)).not.toContain("hash-of-");
    expect(users[0]).not.toHaveProperty("passwordHash");
  });

  it("never includes a password hash in waiting requests", async () => {
    const db = await getDb();
    const book = await insertBook();
    await db.insert(schema.requests).values({ bookId: book.id, userId: "reader" });

    const waiting = await listWaitingRequests(10);
    expect(waiting).toHaveLength(1);
    expect(waiting[0].reader).toEqual({ name: "reader", email: "reader@x.test" });
    expect(JSON.stringify(waiting)).not.toContain("hash-of-");
  });

  it("finds a person by part of the name or address, in any case, with nothing else", async () => {
    const reader = { name: "reader", email: "reader@x.test" };

    expect(await searchPeople("READ")).toEqual([reader]);
    expect(await searchPeople("reader@x")).toEqual([reader]);
    expect(await searchPeople("%")).toEqual([]);
  });

  it("never returns a password hash from a profile update", async () => {
    const result = await updateUserProfileService("reader", "New Name");
    expect(result).toMatchObject({ id: "reader", name: "New Name" });
    expect(result).not.toHaveProperty("passwordHash");
  });
});
