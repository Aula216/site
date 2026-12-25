import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import { listCategoryTree } from "./repository/categories";
import { findBookOfCopy } from "./repository/copies";
import { findJoinedInto } from "./repository/joins";
import { listBooks } from "./repository/titles";
import { addCopyService } from "./service/copies";
import { joinBooksService } from "./service/joins";
import { deleteBookService, getBookByIdService } from "./service/titles";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  await testDb.db.batch(
    ["lib", "ana", "luis"].map((id) =>
      testDb.db
        .prepare(
          "INSERT INTO user (id, email, name, password_hash, created_at) VALUES (?1, ?1 || '@x.test', ?1, 'h', 0)",
        )
        .bind(id),
    ),
  );
});

afterAll(async () => {
  await testDb?.drop();
});

const run = (sql: string, ...values: unknown[]) =>
  testDb.db
    .prepare(sql)
    .bind(...values)
    .run();

const requestBook = (bookId: string, userId: string) =>
  run(
    "INSERT INTO requests (id, user_id, book_id, status) VALUES (?, ?, ?, 'waiting')",
    crypto.randomUUID(),
    userId,
    bookId,
  );

const mark = (table: "user_book_hearts" | "book_watches", bookId: string, userId: string) =>
  run(
    `INSERT INTO ${table} (id, user_id, book_id) VALUES (?, ?, ?)`,
    crypto.randomUUID(),
    userId,
    bookId,
  );

const addPhoto = (bookId: string, url: string) =>
  testDb.db.batch([
    testDb.db
      .prepare("INSERT INTO book_images (id, book_id, image_url, is_cover) VALUES (?, ?, ?, 1)")
      .bind(crypto.randomUUID(), bookId, url),
    testDb.db.prepare("UPDATE books SET image_url = ? WHERE id = ?").bind(url, bookId),
  ]);

const usersOf = async (table: string, bookId: string) => {
  const rows = await testDb.query<{ user_id: string }>(
    `SELECT user_id FROM ${table} WHERE book_id = ? ORDER BY user_id`,
    bookId,
  );
  return rows.map(({ user_id }) => user_id);
};

async function bookNow(id: string) {
  const result = await getBookByIdService(id);
  if (!result.ok) throw new Error("The book is not in the catalogue.");
  return result.value;
}

const blankCopy = {
  origin: "copy",
  volume: null,
  pieces: 1,
  edition: null,
  year: null,
  country: null,
  publisher: null,
  locationId: null,
  donorId: null,
  status: "present",
  condition: null,
  labelled: false,
  notes: null,
} as const;

describe("joining two titles", () => {
  it("moves everything of the repeated title and keeps the code on each copy", async () => {
    const book = await insertBook({ title: "Álgebra 2", author: null, copies: 2 });
    const repeated = await insertBook({ title: "Álgebra II", author: "Rojo", copies: 2 });
    await run("UPDATE books SET isbn = '9789500204422' WHERE id = ?", repeated.id);
    const loan = await insertLoan(repeated.copies[1], "ana");
    await requestBook(repeated.id, "luis");
    for (const id of [book.id, repeated.id]) await mark("user_book_hearts", id, "ana");
    await mark("user_book_hearts", repeated.id, "luis");
    await mark("book_watches", repeated.id, "luis");
    await addPhoto(repeated.id, "https://img.test/rojo.jpg");

    await joinBooksService(book.id, repeated.id, "lib");

    const joined = await bookNow(book.id);
    const codes = [...book.copies, ...repeated.copies].map(({ code }) => code);
    expect(joined.copies.map(({ code }) => code)).toEqual(codes);
    expect(joined.copies.at(-1)?.loanId).toBe(loan.id);
    expect(joined).toMatchObject({
      title: "Álgebra 2",
      author: "Rojo",
      isbn: "9789500204422",
      imageUrl: "https://img.test/rojo.jpg",
    });
    expect(joined.coverImage?.imageUrl).toBe("https://img.test/rojo.jpg");
    expect(await usersOf("requests", book.id)).toEqual(["luis"]);
    expect(await usersOf("user_book_hearts", book.id)).toEqual(["ana", "luis"]);
    expect(await usersOf("book_watches", book.id)).toEqual(["luis"]);

    // A label printed before still finds its book, and the next copy takes a code of its own.
    expect(await findBookOfCopy(repeated.copies[0].code)).toBe(book.id);
    expect((await addCopyService(book.id, blankCopy, "lib")).code).toBe(`${book.code}.5`);
  });

  it("leaves one title in the catalogue, found by either code", async () => {
    const book = await insertBook({ title: "Fourier" });
    const repeated = await insertBook({ title: "Fourier" });
    const countBooks = async () =>
      (await listCategoryTree()).reduce((sum, { bookCount }) => sum + bookCount, 0);
    const before = await countBooks();

    await joinBooksService(book.id, repeated.id, "lib");

    const idsFor = async (search: string) =>
      (await listBooks({ search })).items.map(({ id }) => id);
    expect(await idsFor("Fourier")).toEqual([book.id]);
    expect(await idsFor(repeated.code)).toEqual([book.id]);
    expect(await countBooks()).toBe(before - 1);

    const events = await testDb.query<{ kind: string; detail: string }>(
      "SELECT kind, detail FROM events WHERE subject_id = ?",
      book.id,
    );
    expect(events.map(({ kind, detail }) => [kind, JSON.parse(detail) as unknown])).toEqual([
      ["book.joined", { code: repeated.code, title: "Fourier", isbn: null }],
    ]);
  });

  it("keeps the cover of the title that stays", async () => {
    const book = await insertBook();
    const repeated = await insertBook();
    await addPhoto(book.id, "https://img.test/a.jpg");
    await addPhoto(repeated.id, "https://img.test/b.jpg");

    await joinBooksService(book.id, repeated.id, "lib");

    const { images, imageUrl } = await bookNow(book.id);
    expect(imageUrl).toBe("https://img.test/a.jpg");
    expect(images.map((image) => [image.imageUrl, image.isCover])).toEqual([
      ["https://img.test/a.jpg", true],
      ["https://img.test/b.jpg", false],
    ]);
  });

  it("leads an old address to the last title of a chain, and lets that title be deleted", async () => {
    const [first, second, third] = [await insertBook(), await insertBook(), await insertBook()];
    await joinBooksService(second.id, first.id, "lib");
    await joinBooksService(third.id, second.id, "lib");

    expect(await findJoinedInto(first.id)).toBe(third.id);
    expect(await findJoinedInto(second.id)).toBe(third.id);
    expect((await bookNow(third.id)).copies).toHaveLength(3);

    expect(await deleteBookService(third.id, "lib")).toBe("deleted");
    expect(await findJoinedInto(first.id)).toBeNull();
  });

  it("refuses when one reader asked for both, and moves nothing", async () => {
    const book = await insertBook();
    const repeated = await insertBook();
    for (const id of [book.id, repeated.id]) await requestBook(id, "ana");

    await expect(joinBooksService(book.id, repeated.id, "lib")).rejects.toThrow("pidió los dos");

    expect((await bookNow(repeated.id)).copies).toHaveLength(1);
  });

  it("refuses a title joined with itself or already joined", async () => {
    const book = await insertBook();
    const repeated = await insertBook();
    await expect(joinBooksService(book.id, book.id, "lib")).rejects.toThrow("consigo mismo");

    // Two librarians join the same pair in opposite directions at once.
    const outcomes = await Promise.allSettled([
      joinBooksService(book.id, repeated.id, "lib"),
      joinBooksService(repeated.id, book.id, "lib"),
    ]);

    expect(outcomes.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    const left = outcomes[0].status === "fulfilled" ? book.id : repeated.id;
    expect((await bookNow(left)).copies).toHaveLength(2);
  });
});
