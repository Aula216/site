import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import * as schema from "@/lib/db/schema";
import { lendCopy, refuseRequest, reopenLoan, returnLoan, setAside } from "./actions";
import { loanDueAt } from "./dates";
import {
  createBorrowRequestService,
  getReaderActivityService,
  lendCopyService,
  setAsideService,
} from "./service";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

// Session cookies need a Next.js request, so the session lookup is the only fake.
const caller = vi.hoisted(() => ({ id: "lib" }));

vi.mock("@/features/auth/core/session", () => ({
  getCurrentSession: async () => ({
    session: { id: "s", userId: caller.id, expiresAt: new Date(Date.now() + 60_000) },
    user: {
      id: caller.id,
      email: `${caller.id}@x.test`,
      name: caller.id,
      emailVerified: true,
      role: "librarian",
    },
  }),
}));

/** Starts `call` as the librarian. The action reads the session before its first await, so calls started back to back keep their own caller. */
function as<T>(id: string, call: () => Promise<T>) {
  caller.id = id;
  return call();
}

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);
const failure = (message: string) => ({
  ok: false,
  error: { code: "failed", message: expect.stringContaining(message) },
});
const succeeded = { ok: true };

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    ["ana", "ben", "lib", "lib2", "sus"].map((id) => ({
      id,
      email: `${id}@x.test`,
      name: `Lector ${id}`,
      passwordHash: "h",
      suspendedAt: id === "sus" ? new Date() : null,
      createdAt: new Date(),
    })),
  );
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

/** The mails, which outside production are printed. */
const mailed = () => vi.mocked(console.log).mock.calls.map(([line]) => String(line));

beforeEach(async () => {
  caller.id = "lib";
  vi.spyOn(console, "log").mockReset();
  await testDb.db.batch(
    ["loans", "requests", "events"].map((table) => testDb.db.prepare(`DELETE FROM ${table}`)),
  );
});

const requestsFor = (bookId: string) =>
  testDb.query<{
    id: string;
    user_id: string;
    status: string;
    copy_id: string | null;
    note: string | null;
    decided_by: string | null;
    refusal_reason: string | null;
  }>("SELECT * FROM requests WHERE book_id = ? ORDER BY requested_at, id", bookId);

const loansOf = (copyId: string) =>
  testDb.query<{
    id: string;
    user_id: string;
    request_id: string | null;
    lent_by: string;
    due_at: number;
    outcome: string | null;
    ended_by: string | null;
  }>("SELECT * FROM loans WHERE copy_id = ? ORDER BY lent_at, id", copyId);

const eventKinds = async () =>
  (await testDb.query<{ kind: string }>("SELECT kind FROM events ORDER BY id")).map(
    (event) => event.kind,
  );

async function ask(bookId: string, userId = "ana") {
  await createBorrowRequestService(bookId, userId, null);
  return (await requestsFor(bookId)).find(
    (request) => request.user_id === userId && request.status === "waiting",
  )!.id;
}

const lendTo = (code: string, userId: string) => lendCopy({ code, email: `${userId}@x.test` });

describe("asking for a title", () => {
  it("stores a waiting request with the note and no copy", async () => {
    const book = await insertBook();
    await createBorrowRequestService(book.id, "ana", "para clase");

    expect(await requestsFor(book.id)).toMatchObject([
      { status: "waiting", note: "para clase", copy_id: null },
    ]);
  });

  it("keeps one open request per reader and title, however many arrive at once", async () => {
    const book = await insertBook();
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => createBorrowRequestService(book.id, "ana", null)),
    );

    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    await expect(createBorrowRequestService(book.id, "ana", null)).rejects.toThrow(
      "Ya tienes un pedido abierto",
    );
    await createBorrowRequestService(book.id, "ben", null);
    expect(await requestsFor(book.id)).toHaveLength(2);
  });

  it("refuses a title with nothing to lend, and one that does not exist", async () => {
    const broken = await insertBook({ copies: [{ status: "maintenance" }, { status: "missing" }] });
    const lent = await insertBook();
    await insertLoan(lent.copies[0], "ben");

    for (const book of [broken, lent]) {
      await expect(createBorrowRequestService(book.id, "ana", null)).rejects.toThrow(
        "El libro no está disponible.",
      );
    }
    await expect(createBorrowRequestService(crypto.randomUUID(), "ana", null)).rejects.toThrow(
      "Libro no encontrado.",
    );
  });

  it("refuses a reader with an overdue book until it is back", async () => {
    const late = await insertBook();
    const wanted = await insertBook();
    const loan = await insertLoan(late.copies[0], "ana", { dueAt: daysAgo(1) });

    await expect(createBorrowRequestService(wanted.id, "ana", null)).rejects.toThrow(
      "Tienes un libro vencido",
    );
    await returnLoan({ loanId: loan.id });
    await createBorrowRequestService(wanted.id, "ana", null);
  });
});

describe("setting a copy aside", () => {
  it("binds the chosen copy, records who did it and takes it out of what others can ask for", async () => {
    const book = await insertBook();
    const requestId = await ask(book.id);

    expect(await setAside({ requestId, copyId: book.copies[0].id })).toMatchObject(succeeded);

    expect(await requestsFor(book.id)).toMatchObject([
      { status: "set_aside", copy_id: book.copies[0].id, decided_by: "lib" },
    ]);
    expect(mailed()).toEqual([
      expect.stringMatching(/To ana@x\.test: Hola, Lector ana:[^]*Apartado para ti hasta el/),
    ]);
    await expect(createBorrowRequestService(book.id, "ben", null)).rejects.toThrow(
      "El libro no está disponible.",
    );
    expect(await eventKinds()).toEqual(["request.set_aside"]);
  });

  it("refuses a copy of another title and one that cannot be lent, and leaves the request waiting", async () => {
    const book = await insertBook({
      copies: [{}, { status: "maintenance" }, { status: "missing" }, {}],
    });
    const other = await insertBook();
    await insertLoan(book.copies[3], "ben");
    const requestId = await ask(book.id);

    for (const copy of [other.copies[0], ...book.copies.slice(1)]) {
      expect(await setAside({ requestId, copyId: copy.id })).toEqual(
        failure("ya no está disponible"),
      );
    }
    expect(await requestsFor(book.id)).toMatchObject([{ status: "waiting", copy_id: null }]);
    expect(await eventKinds()).toEqual([]);
  });

  it("gives a copy to one of two librarians who pick it for different readers at once", async () => {
    const book = await insertBook({ copies: 2 });
    const [first, second] = [await ask(book.id, "ana"), await ask(book.id, "ben")];
    const copyId = book.copies[0].id;

    const results = await Promise.all([
      as("lib", () => setAside({ requestId: first, copyId })),
      as("lib2", () => setAside({ requestId: second, copyId })),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results).toContainEqual(failure("ya no está disponible"));
  });

  it("frees the copy once the reader did not come, and lets them ask again", async () => {
    const book = await insertBook();
    await setAsideService(await ask(book.id), book.copies[0].id, "lib", daysAgo(10));

    await createBorrowRequestService(book.id, "ana", null);

    expect((await requestsFor(book.id)).map(({ status }) => status).sort()).toEqual([
      "expired",
      "waiting",
    ]);
  });

  it("frees the copy when the request is refused with a reason, which the reader sees", async () => {
    const book = await insertBook({ title: "Rechazado" });
    const requestId = await ask(book.id);
    await setAside({ requestId, copyId: book.copies[0].id });

    expect(await refuseRequest({ requestId, reason: "  " })).toMatchObject({
      ok: false,
      error: { code: "invalid" },
    });
    expect(await refuseRequest({ requestId, reason: " Solo en sala " })).toMatchObject(succeeded);
    expect(await refuseRequest({ requestId, reason: "Otra vez" })).toEqual(
      failure("ya fue atendido"),
    );

    expect(mailed().slice(1)).toEqual([
      expect.stringMatching(/To ana@x\.test:[^]*Pedido rechazado[^]*Motivo: Solo en sala/),
    ]);
    expect((await getReaderActivityService("ana")).past).toMatchObject([
      { status: "refused", reason: "Solo en sala", book: { title: "Rechazado" } },
    ]);
    await ask(book.id, "ben");
  });
});

describe("lending at the door", () => {
  it("lends the copy typed in lower case, due in 14 days, with no request before", async () => {
    const book = await insertBook({ title: "Óptica" });
    const [copy] = book.copies;
    const now = new Date();

    const result = await lendCopyService(
      { code: copy.code, email: "ana@x.test", newName: null },
      "lib2",
      now,
    );

    expect(result).toMatchObject({ title: "Óptica", reader: "Lector ana" });
    expect(await loansOf(copy.id)).toMatchObject([
      {
        user_id: "ana",
        lent_by: "lib2",
        due_at: loanDueAt(now, 14, []).getTime(),
        request_id: null,
      },
    ]);
    const second = await insertBook();
    expect(
      await lendCopy({ code: ` ${second.copies[0].code.toLowerCase()} `, email: " BEN@x.test " }),
    ).toMatchObject(succeeded);
  });

  it("hands a set-aside copy to its reader only, and closes the request with the loan", async () => {
    const book = await insertBook();
    const [copy] = book.copies;
    const requestId = await ask(book.id);
    await setAside({ requestId, copyId: copy.id });

    expect(await lendTo(copy.code, "ben")).toEqual(failure("está apartado para Lector ana"));
    expect(await lendTo(copy.code, "ana")).toMatchObject(succeeded);

    expect(await requestsFor(book.id)).toMatchObject([{ status: "collected", copy_id: copy.id }]);
    expect(await loansOf(copy.id)).toMatchObject([{ request_id: requestId }]);
    const { current, past } = await getReaderActivityService("ana");
    expect(current).toMatchObject([{ status: "on_loan", copyCode: copy.code }]);
    expect(past).toEqual([]);
  });

  it("closes a request still waiting when its reader takes any copy of the title", async () => {
    const book = await insertBook({ copies: 2 });
    await ask(book.id);

    await lendTo(book.copies[1].code, "ana");

    expect(await requestsFor(book.id)).toMatchObject([
      { status: "collected", copy_id: book.copies[1].id, decided_by: "lib" },
    ]);
  });

  it("registers a person without an account and lends in the same step", async () => {
    const book = await insertBook();

    expect(
      await lendCopy({ code: book.copies[0].code, email: "nueva@unmsm.edu.pe", newName: "Nueva" }),
    ).toMatchObject({ ok: true, value: { reader: "Nueva" } });

    const [person] = await testDb.query(
      "SELECT name, role, password_hash, email_verified, suspended_at FROM user WHERE email = 'nueva@unmsm.edu.pe'",
    );
    expect(person).toEqual({
      name: "Nueva",
      role: "user",
      password_hash: "",
      email_verified: 0,
      suspended_at: null,
    });
    expect(await eventKinds()).toEqual(["person.registered", "loan.lent"]);
  });

  it("lends to the account when a new person's address already has one", async () => {
    const book = await insertBook();

    expect(
      await lendCopy({ code: book.copies[0].code, email: "ana@x.test", newName: "Otro nombre" }),
    ).toMatchObject({ ok: true, value: { reader: "Lector ana" } });
    expect(await eventKinds()).toEqual(["loan.lent"]);
  });

  it("registers nobody with an address from outside the school", async () => {
    const book = await insertBook();

    expect(
      await lendCopy({ code: book.copies[0].code, email: "eva@gmail.com", newName: "Eva" }),
    ).toEqual(failure("Usa tu correo de San Marcos"));
    expect(await testDb.query("SELECT 1 FROM user WHERE email = 'eva@gmail.com'")).toEqual([]);
  });

  it("registers nobody when the copy cannot be lent", async () => {
    const book = await insertBook({ copies: [{ status: "missing" }] });

    expect(
      await lendCopy({ code: book.copies[0].code, email: "nadie@unmsm.edu.pe", newName: "Nadie" }),
    ).toEqual(failure("figura como perdido"));
    expect(await testDb.query("SELECT 1 FROM user WHERE email = 'nadie@unmsm.edu.pe'")).toEqual([]);
  });

  it("says why it refuses, and lends nothing", async () => {
    const book = await insertBook({ copies: [{}, { status: "maintenance" }, {}] });
    const [free, broken, taken] = book.copies;
    await insertLoan(taken, "ben", { dueAt: daysAgo(3) });

    expect(await lendTo("NO.EXISTE", "ana")).toEqual(failure("Ningún ejemplar tiene ese código"));
    expect(await lendTo(broken.code, "ana")).toEqual(failure("está en reparación"));
    expect(await lendTo(taken.code, "ana")).toEqual(failure("figura prestado a Lector ben"));
    expect(await lendTo(free.code, "nadie")).toEqual(failure("Nadie tiene cuenta con ese correo"));
    expect(await lendTo(free.code, "sus")).toEqual(failure("Lector sus está suspendida"));
    expect(await lendTo(free.code, "ben")).toEqual(failure("Lector ben tiene un libro vencido"));
    expect(await loansOf(free.id)).toEqual([]);
    expect(await eventKinds()).toEqual([]);
  });

  it("lends a copy once when two librarians lend it at the same moment", async () => {
    const book = await insertBook();
    const [copy] = book.copies;

    const results = await Promise.all([
      as("lib", () => lendTo(copy.code, "ana")),
      as("lib2", () => lendTo(copy.code, "ben")),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await loansOf(copy.id)).toHaveLength(1);
    expect(await eventKinds()).toEqual(["loan.lent"]);
  });
});

describe("receiving a book", () => {
  it("closes the loan and says whose it was", async () => {
    const book = await insertBook({ title: "Vuelto" });
    const [copy] = book.copies;
    const loan = await insertLoan(copy, "ana");

    expect(await returnLoan({ loanId: loan.id })).toEqual({
      ok: true,
      value: { loanId: loan.id, title: "Vuelto", reader: "Lector ana", wanted: false },
    });
    expect(await loansOf(copy.id)).toMatchObject([{ outcome: "returned", ended_by: "lib" }]);
  });

  it("says that somebody waits for the title", async () => {
    const book = await insertBook({ copies: 2 });
    const { id: loanId } = await insertLoan(book.copies[0], "ana");
    await ask(book.id, "ben");

    expect(await returnLoan({ loanId })).toMatchObject({
      value: { wanted: true },
    });
  });

  it("receives a loan once when two librarians press together", async () => {
    const book = await insertBook();
    const { id: loanId } = await insertLoan(book.copies[0], "ana");

    const results = await Promise.all([
      as("lib", () => returnLoan({ loanId })),
      as("lib2", () => returnLoan({ loanId })),
    ]);

    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results).toContainEqual(failure("ya estaba cerrado"));
  });

  it("undoes a return with its due date, once", async () => {
    const book = await insertBook();
    const { id: loanId, dueAt } = await insertLoan(book.copies[0], "ana");
    expect(await reopenLoan({ loanId })).toEqual(failure("no estaba devuelto"));
    await returnLoan({ loanId });

    expect(await reopenLoan({ loanId })).toMatchObject(succeeded);

    expect(await loansOf(book.copies[0].id)).toMatchObject([
      { outcome: null, ended_by: null, due_at: dueAt.getTime() },
    ]);
    expect(await reopenLoan({ loanId })).toEqual(failure("no estaba devuelto"));
    expect(await reopenLoan({ loanId: crypto.randomUUID() })).toEqual(failure("no existe"));
  });

  it("refuses to undo once the copy went to another reader or waits for one", async () => {
    const lent = await insertBook();
    const held = await insertBook();
    const first = await insertLoan(lent.copies[0], "ana");
    const second = await insertLoan(held.copies[0], "ana");
    await returnLoan({ loanId: first.id });
    await returnLoan({ loanId: second.id });
    await lendTo(lent.copies[0].code, "ben");
    await setAside({ requestId: await ask(held.id, "ben"), copyId: held.copies[0].id });

    for (const { id } of [first, second]) {
      expect(await reopenLoan({ loanId: id })).toEqual(failure("ya es de otro lector"));
    }
  });
});
