// @vitest-environment happy-dom

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { SQLiteSyncDialect } from "drizzle-orm/sqlite-core";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import { endOfLimaDay } from "@/lib/lima";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import * as schema from "@/lib/db/schema";
import LoansPage from "@/app/(staff)/admin/loans/page";
import TodayPage from "@/app/(staff)/hoy/page";
import { loanCountsStatement, openLoansQuery } from "./repository/loans";
import { waitingRequestsQuery } from "./repository/requests";
import { LOANS_PAGE_SIZE } from "./schemas";
import { getLoanListService, getTodayService } from "./service";
import { DeskBox } from "./components/desk-box";
import { LoanDesk } from "./components/loan-desk";
import { searchDeskCopies } from "./repository/desk";

// Client components read the router, which needs a mounted Next.js app.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ refresh: () => {}, replace: () => {} }),
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

// Session cookies need a Next.js request, so the session lookup is the only fake.
vi.mock("@/features/auth/core/session", () => ({
  getCurrentSession: async () => ({
    session: { id: "s", userId: "lib", expiresAt: new Date(Date.now() + 60_000) },
    user: { id: "lib", email: "lib@x.test", name: "lib", emailVerified: true, role: "librarian" },
  }),
}));

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    ["ana", "ben", "lib"].map((id) => ({
      id,
      email: `${id}@x.test`,
      name: `Lector ${id}`,
      passwordHash: "h",
      emailVerified: true,
      createdAt: new Date(),
    })),
  );
  await db.insert(schema.onboarding).values({ userId: "lib" });
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

afterEach(cleanup);

beforeEach(async () => {
  await testDb.db.batch(
    ["loans", "requests"].map((table) => testDb.db.prepare(`DELETE FROM ${table}`)),
  );
});

async function ask(
  bookId: string,
  userId: string,
  values: Partial<typeof schema.requests.$inferInsert> = {},
) {
  const db = await getDb();
  const [row] = await db
    .insert(schema.requests)
    .values({ userId, bookId, ...values })
    .returning();
  return row;
}

async function lend(title: string, dueInDays: number, userId = "ana") {
  const book = await insertBook({ title });
  const loan = await insertLoan(book.copies[0], userId, { dueAt: daysFromNow(dueInDays) });
  return { ...loan, copyCode: book.copies[0].code };
}

const titles = (rows: { book: { title: string } }[]) => rows.map((row) => row.book.title);

describe("today", () => {
  it("lists waiting requests oldest first, copies to collect, and loans due today", async () => {
    const [newer, older, held, gone, refused] = await Promise.all(
      ["Nuevo", "Antiguo", "Apartado", "Vencido", "Negado"].map((title) => insertBook({ title })),
    );
    await ask(newer.id, "ana", { requestedAt: daysFromNow(-1) });
    await ask(older.id, "ben", { requestedAt: daysFromNow(-3), note: "para el lunes" });
    const setAside = { status: "set_aside", decidedBy: "lib" } as const;
    await ask(held.id, "ana", {
      ...setAside,
      copyId: held.copies[0].id,
      heldUntil: daysFromNow(1),
    });
    await ask(gone.id, "ana", {
      ...setAside,
      copyId: gone.copies[0].id,
      heldUntil: daysFromNow(-1),
    });
    await ask(refused.id, "ana", { status: "refused", refusalReason: "No" });
    await insertLoan((await insertBook({ title: "Hoy" })).copies[0], "ana", {
      dueAt: endOfLimaDay(new Date()),
    });
    await lend("Atrasado", -3);
    await lend("Luego", 5);

    const today = await getTodayService();

    expect(titles(today.waiting)).toEqual(["Antiguo", "Nuevo"]);
    expect(today.waiting[0]).toMatchObject({
      note: "para el lunes",
      reader: { name: "Lector ben", email: "ben@x.test" },
    });
    expect(titles(today.held)).toEqual(["Apartado"]);
    expect(titles(today.dueToday)).toEqual(["Hoy"]);
    expect(today.counts).toEqual({ waiting: 2, held: 1, open: 3, overdue: 1 });
  });

  it("offers only the copies that can be set aside, lowest number first, with their place", async () => {
    const db = await getDb();
    const [bay] = await db
      .insert(schema.locations)
      .values({ cabinet: "Estante", shelf: 2, bay: 3 })
      .returning();
    const book = await insertBook({
      copies: [{ locationId: bay.id }, { status: "maintenance" }, {}, { status: "missing" }, {}],
    });
    await insertLoan(book.copies[2], "ben");
    await ask(book.id, "ana");

    const [{ lendableCopies }] = (await getTodayService()).waiting;

    expect(lendableCopies).toMatchObject([
      { code: book.copies[0].code, location: { cabinet: "Estante", shelf: 2, bay: 3 } },
      { code: book.copies[4].code, location: null },
    ]);
  });
});

describe("the loan list", () => {
  it("puts the longest overdue first, then by due date, and drops what came back", async () => {
    await lend("P1", 5);
    await lend("P2", -3);
    await lend("P3", -10);
    await insertLoan((await insertBook({ title: "Vuelto" })).copies[0], "ana", {
      outcome: "returned",
      endedAt: new Date(),
      endedBy: "lib",
    });

    const list = await getLoanListService(1);

    expect(titles(list.items)).toEqual(["P3", "P2", "P1"]);
    expect(list.counts).toMatchObject({ open: 3, overdue: 2 });
  });

  it("searches by title, reader and the code on the spine", async () => {
    const optics = await lend("Óptica aplicada", 3, "ana");
    await lend("Mecánica", 3, "ben");
    const found = async (query: string) =>
      titles((await getLoanListService(1, undefined, query)).items);

    expect(await found("óptica")).toEqual(["Óptica aplicada"]);
    expect(await found("Lector ben")).toEqual(["Mecánica"]);
    expect(await found(optics.copyCode.toLowerCase())).toEqual(["Óptica aplicada"]);
  });

  it("splits a long list into pages and clamps a page past the end", async () => {
    await Promise.all(Array.from({ length: LOANS_PAGE_SIZE + 1 }, () => lend("Muchos", 3)));

    expect((await getLoanListService(1)).items).toHaveLength(LOANS_PAGE_SIZE);
    const beyond = await getLoanListService(99);
    expect(beyond).toMatchObject({ page: 2, pageCount: 2, total: LOANS_PAGE_SIZE + 1 });
    expect(beyond.items).toHaveLength(1);
  }, 60_000);
});

describe("query plans", () => {
  async function planOf(sql: string, params: unknown[]) {
    const rows = await testDb.query<{ detail: string }>(`EXPLAIN QUERY PLAN ${sql}`, ...params);
    return rows.map((row) => row.detail);
  }

  it("reads the queue through its index and sorts only the copies of one title", async () => {
    const { sql, params } = waitingRequestsQuery(await getDb(), 50).toSQL();
    const plan = await planOf(sql, params);

    expect(plan[0]).toBe("SCAN requests USING INDEX requests_queue_idx");
    expect(plan.filter((step) => step.startsWith("SCAN"))).toHaveLength(1);
    expect(plan.filter((step) => step.includes("TEMP B-TREE"))).toEqual([
      "USE TEMP B-TREE FOR json_group_array(ORDER BY)",
    ]);
  });

  it("reads the loans through the due-date index without sorting", async () => {
    const { sql, params } = openLoansQuery(await getDb(), { limit: 25 }).toSQL();
    const plan = await planOf(sql, params);

    expect(plan[0]).toBe("SCAN loans USING INDEX loans_due_idx");
    expect(plan.filter((step) => step.startsWith("SCAN"))).toHaveLength(1);
    expect(plan.join("\n")).not.toContain("TEMP B-TREE");
  });

  it("counts every list from a partial index", async () => {
    const { sql, params } = new SQLiteSyncDialect().sqlToQuery(loanCountsStatement(new Date()));
    const steps = (await planOf(sql, params)).filter((step) => /\b(requests|loans)\b/.test(step));

    expect(steps).toHaveLength(4);
    expect(steps.every((step) => step.includes("USING") && step.includes("INDEX"))).toBe(true);
  });
});

describe("the staff pages", () => {
  const markup = async (page: Promise<React.ReactNode>) => renderToStaticMarkup(await page);
  const loansPage = (searchParams: Record<string, string> = {}) =>
    markup(LoansPage({ searchParams: Promise.resolve(searchParams) }));

  it("names every control of the day by the title and the reader it acts on", async () => {
    const book = await insertBook({ title: "Física General", copies: 2 });
    const held = await insertBook({ title: "Apartado" });
    await ask(book.id, "ana");
    await ask(held.id, "ben", {
      status: "set_aside",
      copyId: held.copies[0].id,
      heldUntil: daysFromNow(1),
    });

    const page = await markup(TodayPage({}));

    expect(page).toContain('aria-label="Ejemplar para Lector ana"');
    expect(page).toContain('aria-label="Apartar Física General para Lector ana"');
    expect(page).toContain('aria-label="Rechazar Física General de Lector ana"');
    expect(page).toContain('aria-label="Entregar Apartado a Lector ben"');
    expect(page).not.toContain("Vencen hoy");
  });

  it("marks an overdue loan with words, not only a color", async () => {
    await lend("Atrasado", -4);

    const page = await loansPage();

    expect(page).toContain("Vencido hace 4 días");
    expect(page).toContain("1 vencido<");
  });

  it("falls back to the first page for a bad parameter, and offers a way out of an empty search", async () => {
    expect(await loansPage({ page: "-3" })).toContain("No hay libros prestados");
    const empty = await loansPage({ q: "zzz" });
    expect(empty).toContain("Nada coincide");
    expect(empty).toContain('href="/admin/loans"');
  });
});

describe("working the lists", () => {
  const outcomeOf = async (id: string) =>
    (
      await testDb.query<{ outcome: string | null }>("SELECT outcome FROM loans WHERE id = ?", id)
    )[0].outcome;
  const requestOf = async (id: string) =>
    (
      await testDb.query<{ status: string; copy_id: string | null }>(
        "SELECT status, copy_id FROM requests WHERE id = ?",
        id,
      )
    )[0];
  const showLoans = async (query = "") =>
    render(createElement(LoanDesk, { list: await getLoanListService(1, undefined, query) }));
  const showToday = async (code?: string) =>
    render(await TodayPage({ searchParams: Promise.resolve({ code }) }));
  /** Types and presses Enter at once, as a scanner does. */
  const typeInBox = (text: string) => {
    const box = screen.getByRole("combobox", { name: "Código, título o lector" });
    fireEvent.change(box, { target: { value: text } });
    fireEvent.keyDown(box, { key: "Enter" });
  };

  it("receives a loan with one press and no confirmation", async () => {
    const loan = await lend("De vuelta", 2);
    await showLoans();

    fireEvent.click(screen.getByRole("button", { name: "Recibir De vuelta de Lector ana" }));

    await waitFor(async () => expect(await outcomeOf(loan.id)).toBe("returned"));
  });

  it("receives the only match on Enter in the search, and nothing while several match", async () => {
    const first = await lend("Física uno", 2);
    const second = await lend("Física dos", 2, "ben");

    await showLoans("Física");
    fireEvent.submit(screen.getByRole("search"));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect([await outcomeOf(first.id), await outcomeOf(second.id)]).toEqual([null, null]);
    cleanup();

    await showLoans(first.copyCode);
    fireEvent.submit(screen.getByRole("search"));
    await waitFor(async () => expect(await outcomeOf(first.id)).toBe("returned"));
    expect(await outcomeOf(second.id)).toBeNull();
  });

  it("walks the buttons with the arrow keys and focuses the search with a slash", async () => {
    await lend("Primero", -5);
    await lend("Segundo", 2, "ben");
    await showLoans();
    const [first, second] = screen.getAllByRole("button", { name: /^Recibir / });

    first.focus();
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(document.body, { key: "/" });
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
  });

  it("sets aside the copy the librarian picked", async () => {
    const book = await insertBook({ title: "Pedido", copies: 2 });
    const request = await ask(book.id, "ana");
    await showToday();

    fireEvent.change(screen.getByRole("combobox", { name: "Ejemplar para Lector ana" }), {
      target: { value: book.copies[1].id },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apartar Pedido para Lector ana" }));

    await waitFor(async () =>
      expect(await requestOf(request.id)).toEqual({
        status: "set_aside",
        copy_id: book.copies[1].id,
      }),
    );
  });

  it("asks for a reason before it refuses", async () => {
    const book = await insertBook({ title: "Negado" });
    const request = await ask(book.id, "ana");
    await showToday();

    fireEvent.click(screen.getByRole("button", { name: "Rechazar Negado de Lector ana" }));
    fireEvent.click(screen.getByRole("button", { name: "Rechazar" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect((await requestOf(request.id)).status).toBe("waiting");

    fireEvent.change(screen.getByLabelText(/Motivo/), { target: { value: "Solo en sala" } });
    fireEvent.click(screen.getByRole("button", { name: "Rechazar" }));
    await waitFor(async () => expect((await requestOf(request.id)).status).toBe("refused"));
  });

  it("lends at the door to a person found by name", async () => {
    const book = await insertBook({ title: "En mano" });
    render(createElement(DeskBox));

    typeInBox(book.copies[0].code);
    await screen.findByText("Otro libro");
    fireEvent.change(screen.getByLabelText("¿Quién se lo lleva?"), { target: { value: "ben" } });
    const people = await screen.findByRole("list", { name: "Personas" });
    fireEvent.click(within(people).getByRole("button", { name: /Lector ben/ }));
    fireEvent.click(screen.getByRole("button", { name: "Prestar" }));

    await waitFor(async () =>
      expect(await testDb.query("SELECT user_id, lent_by FROM loans")).toEqual([
        { user_id: "ben", lent_by: "lib" },
      ]),
    );
  });

  it("receives a scanned copy, and hands over one set aside to who asked for it", async () => {
    const loan = await lend("De vuelta", 2);
    render(createElement(DeskBox));
    typeInBox(loan.copyCode.toLowerCase());
    await waitFor(async () => expect(await outcomeOf(loan.id)).toBe("returned"));

    const book = await insertBook({ title: "Apartado" });
    const request = await ask(book.id, "ben", {
      status: "set_aside",
      copyId: book.copies[0].id,
      heldUntil: daysFromNow(1),
    });
    typeInBox(book.copies[0].code);
    await waitFor(async () => expect((await requestOf(request.id)).status).toBe("collected"));
  });

  it("opens with the copy whose label was scanned, and waits for a press to receive it", async () => {
    const loan = await lend("Con etiqueta", 2);
    await showToday(loan.copyCode);

    const copy = await screen.findByRole("option", { name: /Con etiqueta/ });
    expect(await outcomeOf(loan.id)).toBeNull();
    fireEvent.click(copy);
    await waitFor(async () => expect(await outcomeOf(loan.id)).toBe("returned"));
  });

  it("does nothing on Enter while several copies match", async () => {
    const book = await insertBook({ title: "Dos iguales", copies: 2 });
    await insertLoan(book.copies[0], "ana");
    render(createElement(DeskBox));

    typeInBox("dos iguales");

    expect(await screen.findAllByRole("option")).toHaveLength(2);
    expect(await testDb.query("SELECT id FROM loans WHERE outcome IS NOT NULL")).toEqual([]);
  });
});

describe("the desk search", () => {
  const search = async (query: string) =>
    (await searchDeskCopies(query, new Date())).map(({ code, state }) => [code, state]);

  it("finds a copy by title, code or reader, the ones that are out first", async () => {
    const { copies } = await insertBook({ title: "Óptica rara", copies: 3 });
    await insertLoan(copies[2], "ana");

    expect(await search("optica rara")).toEqual([
      [copies[2].code, "on_loan"],
      [copies[0].code, "in_room"],
      [copies[1].code, "in_room"],
    ]);
    expect(await search("rara ANA")).toEqual([[copies[2].code, "on_loan"]]);
    expect((await search(copies[1].code.toLowerCase()))[0]).toEqual([copies[1].code, "in_room"]);
  });

  it("frees a copy when its hold ends, and shows the ones nobody can take", async () => {
    const { id, copies } = await insertBook({
      title: "Estados",
      copies: [{}, {}, { status: "missing" }],
    });
    const hold = (copyId: string, readerId: string, days: number) =>
      ask(id, readerId, { status: "set_aside", copyId, heldUntil: daysFromNow(days) });
    await hold(copies[0].id, "ana", 1);
    await hold(copies[1].id, "ben", -1);

    expect(Object.fromEntries(await search("estados"))).toEqual({
      [copies[0].code]: "held",
      [copies[1].code]: "in_room",
      [copies[2].code]: "missing",
    });
  });
});
