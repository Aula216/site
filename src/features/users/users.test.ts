import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook } from "@/testing/fixtures";
import * as schema from "@/lib/db/schema";
import { listWaitingRequests } from "@/features/loans/repository/requests";
import { sendLibrarianWelcome } from "./librarian-mail";
import { listUsers, searchPeople } from "./repository";
import { addSlotService } from "@/features/calendar/service";
import {
  addLibrarianService,
  editPersonService,
  setUserSuspendedService,
  updateUserProfileService,
  updateUserRoleService,
} from "./service";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const monday = { weekday: 1, startsAt: 600, endsAt: 720 };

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

describe("a librarian added by name", () => {
  const byName = async (name: string) => (await listUsers()).find((one) => one.name === name)!;
  const turnsOf = (userId: string) =>
    testDb.query("SELECT starts_at FROM weekly_slots WHERE user_id = ?", userId);

  it("has turns before an account, and nobody can lend to them or see their id as an address", async () => {
    await addLibrarianService("admin", { name: "Nora", email: null });
    const nora = await byName("Nora");
    await addSlotService({ ...monday, userId: nora.id }, "admin");

    expect(nora).toMatchObject({ email: null, claimed: false, role: "librarian" });
    expect(await turnsOf(nora.id)).toHaveLength(1);
    expect(await searchPeople("Nora")).toEqual([]);
  });

  it("takes an address nobody uses, and then only a correction", async () => {
    const nora = await byName("Nora");
    await editPersonService("admin", {
      userId: nora.id,
      name: "Nora Paz",
      email: "nora@unmsm.edu.pe",
    });
    expect(await byName("Nora Paz")).toMatchObject({ id: nora.id, email: "nora@unmsm.edu.pe" });

    const outsider = { name: "Nora Paz", email: "nora@gmail.com" };
    await expect(editPersonService("admin", { userId: nora.id, ...outsider })).rejects.toThrow(
      "San Marcos",
    );
    await expect(addLibrarianService("admin", outsider)).rejects.toThrow("San Marcos");

    const reader = { userId: nora.id, name: "Nora Paz", email: "reader@x.test" };
    await expect(editPersonService("admin", reader)).rejects.toThrow("es de otra cuenta");
    await expect(
      addLibrarianService("admin", { name: "Otra", email: "reader@x.test" }),
    ).rejects.toThrow("ya tiene cuenta");
  });

  it("gives the turns and the role to the account that has the address", async () => {
    const db = await getDb();
    await db.insert(schema.user).values({
      id: "omar",
      email: "omar@x.test",
      name: "Omar Rojas",
      passwordHash: "hash-of-omar",
      createdAt: new Date(),
    });
    await addLibrarianService("admin", { name: "Omar", email: null });
    const added = await byName("Omar");
    await addSlotService({ ...monday, userId: added.id }, "admin");
    await editPersonService("admin", { userId: added.id, name: "Omar", email: "omar@x.test" });

    expect(await roleOf("omar")).toBe("librarian");
    expect(await turnsOf("omar")).toHaveLength(1);
    expect(await byName("Omar")).toBeUndefined();
    expect(
      await testDb.query(
        "SELECT 1 FROM events WHERE subject_id = ? OR detail LIKE ?",
        added.id,
        `%${added.id}%`,
      ),
    ).toEqual([]);
  });

  it("leaves the data of someone who has an account to them", async () => {
    await expect(
      editPersonService("admin", { userId: "omar", name: "X", email: null }),
    ).rejects.toThrow("ya usa su cuenta");
  });
});

describe("the welcome of a librarian", () => {
  async function mailTo(userId: string | null) {
    const send = vi.fn();
    if (userId) await sendLibrarianWelcome(userId, { sender: { send }, production: true });
    return send.mock.calls.map(([message]) => `${message.to} ${message.text.split(" ").at(-1)}`);
  }

  it("goes once to a reader who becomes one, and not to a person with no address", async () => {
    const db = await getDb();
    await db.insert(schema.user).values({
      id: "ines",
      email: "ines@x.test",
      name: "Inés",
      passwordHash: "hash-of-ines",
      createdAt: new Date(),
    });
    const promote = (role: "librarian" | "admin") => updateUserRoleService("admin", "ines", role);

    expect(await mailTo(await promote("librarian"))).toEqual([
      expect.stringMatching(/^ines@x\.test .*\/bienvenida$/),
    ]);
    expect(await promote("admin")).toBeNull();
    expect(await addLibrarianService("admin", { name: "Pía", email: null })).toBeNull();
  });

  it("sends somebody with no password to create one, when their address is known", async () => {
    const pia = (await listUsers()).find(({ name }) => name === "Pía")!;
    const known = { userId: pia.id, name: "Pía", email: "pia@unmsm.edu.pe" };

    expect(await mailTo(await editPersonService("admin", known))).toEqual([
      expect.stringMatching(/^pia@unmsm\.edu\.pe .*\/auth\/reset-password\?next=\/bienvenida$/),
    ]);
    expect(await editPersonService("admin", { ...known, name: "Pía Luna" })).toBeNull();
  });
});

describe("what staff can read about users", () => {
  it("never includes a password hash in the user list", async () => {
    const users = await listUsers();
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
