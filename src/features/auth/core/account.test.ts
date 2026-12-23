import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { verifyPasswordHash } from "./password";
import { saveAccount } from "./account";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "@/testing/database";

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

async function findUser(email: string) {
  const db = await getDb();
  const [row] = await db.select().from(schema.user).where(eq(schema.user.email, email));
  return row;
}

describe("saveAccount", () => {
  it("creates a verified account with the role, whose password signs in", async () => {
    const db = await getDb();
    expect(
      await saveAccount(db, {
        email: "a@x.test",
        role: "librarian",
        name: "A",
        password: "s3cret pass",
      }),
    ).toBe("created");

    const row = await findUser("a@x.test");
    expect(row).toMatchObject({ name: "A", role: "librarian", emailVerified: true });
    expect(await verifyPasswordHash(row.passwordHash, "s3cret pass")).toBe(true);
  });

  it("promotes an existing account and keeps its password and name", async () => {
    const db = await getDb();
    await db.insert(schema.user).values({
      id: "u1",
      email: "b@x.test",
      passwordHash: "stored",
      name: "B",
      createdAt: new Date(),
    });

    expect(await saveAccount(db, { email: " B@X.test", role: "admin" })).toBe("updated");

    expect(await findUser("b@x.test")).toMatchObject({
      name: "B",
      passwordHash: "stored",
      role: "admin",
      emailVerified: true,
    });
  });

  it("changes the password of an existing account only when one is given", async () => {
    const db = await getDb();
    await saveAccount(db, { email: "b@x.test", role: "admin", password: "new password" });

    const row = await findUser("b@x.test");
    expect(await verifyPasswordHash(row.passwordHash, "new password")).toBe(true);
  });

  it("refuses to create an account without a name and a password", async () => {
    const db = await getDb();
    await expect(
      saveAccount(db, { email: "c@x.test", role: "admin", password: "pw" }),
    ).rejects.toThrow("No account has the email c@x.test");
    expect(await findUser("c@x.test")).toBeUndefined();
  });
});
