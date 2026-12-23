import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "./index";
import * as schema from "./schema";
import { runDemoSeed } from "@/seed/demo";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    ["u1", "u2", "u3"].map((id) => ({
      id,
      email: `${id}@example.com`,
      passwordHash: "x",
      name: id,
      createdAt: new Date(),
    })),
  );
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

describe("migrations", () => {
  it("let the database fill in ids and timestamps the app does not set", async () => {
    const before = Date.now();
    const book = await insertBook();

    expect(book.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(book.createdAt.getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(book.createdAt.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
    expect(book.copies[0]).toMatchObject({
      origin: "original",
      status: "present",
      pieces: 1,
      labelled: true,
    });
  });

  it("delete a user's sessions with the user", async () => {
    const db = await getDb();
    await db.insert(schema.user).values({
      id: "gone",
      email: "gone@example.com",
      passwordHash: "x",
      name: "G",
      createdAt: new Date(),
    });
    await db.insert(schema.session).values({ id: "s1", userId: "gone", expiresAt: new Date() });

    await db.delete(schema.user).where(eq(schema.user.id, "gone"));

    expect(await testDb.query("SELECT id FROM session")).toEqual([]);
  });
});

describe("copy constraints", () => {
  it("reject a status, origin, condition or piece count the library does not use", async () => {
    const book = await insertBook({ copies: 0 });
    const db = await getDb();
    const bad = (override: Record<string, unknown>) =>
      db
        .insert(schema.copies)
        .values({ bookId: book.id, number: 1, code: `${book.code}.1`, ...override } as never);

    await expect(bad({ status: "lost" })).rejects.toThrow();
    await expect(bad({ origin: "borrowed" })).rejects.toThrow();
    await expect(bad({ condition: "mint" })).rejects.toThrow();
    await expect(bad({ pieces: 0 })).rejects.toThrow();
  });

  it("refuse two copies with the same number or code", async () => {
    const book = await insertBook({ copies: 1 });
    const db = await getDb();

    await expect(
      db.insert(schema.copies).values({ bookId: book.id, number: 1, code: `${book.code}.9` }),
    ).rejects.toThrow();
    await expect(
      db.insert(schema.copies).values({ bookId: book.id, number: 2, code: `${book.code}.1` }),
    ).rejects.toThrow();
  });

  it("delete a title's copies, hearts and requests with the title", async () => {
    const book = await insertBook({ copies: 2 });
    const db = await getDb();
    await db.insert(schema.userBookHearts).values({ userId: "u1", bookId: book.id });
    await db.insert(schema.requests).values({ userId: "u1", bookId: book.id });

    await db.delete(schema.books).where(eq(schema.books.id, book.id));

    for (const table of ["copies", "user_book_hearts", "requests"]) {
      expect(
        await testDb.query(`SELECT 1 FROM ${table} WHERE book_id = ?`, book.id),
        table,
      ).toEqual([]);
    }
  });
});

describe("request constraints", () => {
  it("refuse a set-aside request without a copy or a date, and a refusal without a reason", async () => {
    const book = await insertBook();
    const db = await getDb();
    const copyId = book.copies[0].id;
    const request = (values: Partial<typeof schema.requests.$inferInsert>) =>
      db.insert(schema.requests).values({ userId: "u1", bookId: book.id, ...values });

    await expect(request({ status: "set_aside", heldUntil: new Date() })).rejects.toThrow();
    await expect(request({ status: "set_aside", copyId })).rejects.toThrow();
    await expect(request({ status: "refused", refusalReason: " " })).rejects.toThrow();
    await request({ status: "set_aside", copyId, heldUntil: new Date() });
  });
});

describe("loan constraints", () => {
  const ended = { outcome: "returned", endedAt: new Date(), endedBy: "u3" } as const;

  it("refuse a copy of another title", async () => {
    const mine = await insertBook();
    const theirs = await insertBook();

    await expect(insertLoan({ id: theirs.copies[0].id, bookId: mine.id }, "u1")).rejects.toThrow();
  });

  it("refuse an outcome without who closed the loan and when", async () => {
    const book = await insertBook();

    await expect(insertLoan(book.copies[0], "u1", { outcome: "returned" })).rejects.toThrow();
    await expect(insertLoan(book.copies[0], "u1", { endedAt: new Date() })).rejects.toThrow();
  });

  it("refuse a second open loan on the same copy, and allow it once the first has ended", async () => {
    const [copy] = (await insertBook()).copies;
    const db = await getDb();

    await insertLoan(copy, "u1");
    await expect(insertLoan(copy, "u2")).rejects.toThrow();

    await db.update(schema.loans).set(ended).where(eq(schema.loans.copyId, copy.id));
    await insertLoan(copy, "u2");
  });

  it("keep the copy, the title and the reader that a loan names, even once it has ended", async () => {
    const book = await insertBook();
    const db = await getDb();
    await insertLoan(book.copies[0], "u1", ended);

    await expect(
      db.delete(schema.copies).where(eq(schema.copies.id, book.copies[0].id)),
    ).rejects.toThrow();
    await expect(db.delete(schema.books).where(eq(schema.books.id, book.id))).rejects.toThrow();
    await expect(db.delete(schema.user).where(eq(schema.user.id, "u1"))).rejects.toThrow();
  });
});

describe("demo seed", () => {
  it("can run twice without duplicating accounts", async () => {
    const db = await getDb();
    await runDemoSeed(db, "seed-password");
    await runDemoSeed(db, "seed-password");

    const [{ users }] = await testDb.query<{ users: number }>(
      "SELECT count(*) AS users FROM user WHERE email LIKE '%@unmsm.edu.pe'",
    );
    expect(users).toBe(3);
  });
});

describe("queries", () => {
  it("search books regardless of letter case and accents", async () => {
    await insertBook({ title: "Introducción a la Física", author: "Ñandú" });
    const { listBooks } = await import("@/features/books/repository/titles");

    expect((await listBooks({ search: "INTRODUCCION fisica" })).items.map((b) => b.title)).toEqual([
      "Introducción a la Física",
    ]);
    expect((await listBooks({ search: "nandu" })).items.map((b) => b.title)).toEqual([
      "Introducción a la Física",
    ]);
  });
});
