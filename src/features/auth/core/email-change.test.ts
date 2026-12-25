import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import {
  askForEmail,
  enterEmailCode,
  sendVerificationEmailBucket,
  verifyEmailCodeBucket,
} from "./email-verification";
import { claimPasswordReset, issuePasswordReset } from "./password-reset";

const ana = { id: "ana", email: "ana@x.test" };

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

beforeEach(async () => {
  const db = await getDb();
  await db.delete(schema.user);
  await db.insert(schema.user).values([
    { ...ana, name: "Ana", passwordHash: "x", emailVerified: true, createdAt: new Date() },
    {
      id: "luis",
      email: "luis@unmsm.edu.pe",
      name: "Luis",
      passwordHash: "x",
      createdAt: new Date(),
    },
  ]);
  await sendVerificationEmailBucket.reset(ana.id);
  await verifyEmailCodeBucket.reset(ana.id);
});

/** Asks for the address as Ana and returns the code that was sent to it. */
async function codeFor(typed: string) {
  let code = "";
  await askForEmail(ana, typed, async (_to, sent) => {
    code = sent;
  });
  return code;
}

async function emailOfAna() {
  const [row] = await testDb.query<{ email: string }>("SELECT email FROM user WHERE id = 'ana'");
  return row.email;
}

describe("changing the email of an account", () => {
  it("keeps the old address until the code sent to the new one is entered", async () => {
    const code = await codeFor(" Nueva@UNMSM.edu.pe ");
    expect(await emailOfAna()).toBe("ana@x.test");

    expect(await enterEmailCode(ana.id, code)).toBeNull();
    expect(await emailOfAna()).toBe("nueva@unmsm.edu.pe");
  });

  it("refuses the address of another account without sending a code", async () => {
    await expect(codeFor("luis@unmsm.edu.pe")).rejects.toThrow("Ese correo ya es de otra cuenta.");
  });

  it("takes only an address of the school, though an older one can still get its code", async () => {
    for (const typed of ["ana@gmail.com", "ana@fake-unmsm.edu.pe", "ana@unmsm.edu.pe.test"]) {
      await expect(codeFor(typed)).rejects.toThrow("Usa tu correo de San Marcos");
    }
    expect(await codeFor(ana.email)).toMatch(/^\d{6}$/);
  });

  it("refuses an address somebody else took while the code was on its way", async () => {
    const code = await codeFor("nueva@unmsm.edu.pe");
    await testDb.db.prepare("UPDATE user SET email = 'nueva@unmsm.edu.pe' WHERE id = 'luis'").run();

    expect(await enterEmailCode(ana.id, code)).toBe("Ese correo ya es de otra cuenta.");
    expect(await emailOfAna()).toBe("ana@x.test");
  });

  it("ends a password reset whose code went to the old address", async () => {
    let resetCode = "";
    const { token, delivery } = await issuePasswordReset(ana.id, ana.email, async (_to, sent) => {
      resetCode = sent;
    });
    await delivery;

    await enterEmailCode(ana.id, await codeFor("nueva@unmsm.edu.pe"));

    expect((await claimPasswordReset(token, resetCode)).ok).toBe(false);
  });
});
