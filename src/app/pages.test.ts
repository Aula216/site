import type { ReactNode } from "react";
import { prerender } from "react-dom/static.edge";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import * as schema from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import AboutPage from "@/app/(site)/about/page";
import BookPage from "@/app/(site)/books/[id]/page";
import DonorPage from "@/app/(site)/donors/[id]/page";
import DonorsPage from "@/app/(site)/donors/page";
import ProfilePage from "@/app/(site)/profile/page";
import { formatDay } from "@/features/loans/format";

// Session cookies and the app router need a Next.js request, so these are the only fakes.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => {} }),
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));
vi.mock("@/features/auth/core/session", () => ({
  getCurrentSession: async () => ({
    session: { id: "s", userId: "reader-1", expiresAt: new Date(Date.now() + 60_000) },
    user: {
      id: "reader-1",
      email: "reader@example.com",
      name: "Reader",
      emailVerified: true,
      role: "user",
    },
  }),
}));

const DAY_MS = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY_MS);
const dueDate = daysFromNow(7);
const heldUntil = daysFromNow(2);

let testDb: TestDatabase;

/** The pages hold async components, which only the streaming renderer waits for. */
async function html(page: Promise<ReactNode>) {
  const { prelude } = await prerender(await page);
  return (await new Response(prelude).text()).replaceAll("<!-- -->", "");
}

/** The text of each list item that mentions a title, so one row is judged on its own. */
function row(markup: string, title: string) {
  return markup.split("<li").find((item) => item.includes(title)) ?? "";
}

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.donors).values([
    { id: "donor-wide", name: "Donante Ancho" },
    { id: "donor-deep", name: "Donante Hondo" },
    { id: "donor-empty", name: "Donante Vacio" },
  ]);
  await insertBook({ title: "Uno", copies: [{ donorId: "donor-wide" }] });
  await insertBook({ title: "Dos", copies: [{ donorId: "donor-wide" }] });
  await insertBook({ title: "Tres", copies: [{ donorId: "donor-wide" }] });
  await insertBook({
    title: "Cuatro",
    copies: [{ donorId: "donor-deep" }, { donorId: "donor-deep" }],
  });

  await db.insert(schema.user).values({
    id: "reader-1",
    email: "reader@example.com",
    name: "Reader",
    passwordHash: "hash",
    emailVerified: true,
    createdAt: new Date(),
  });
  const lent = await insertBook({ title: "Prestado", copies: 1 });
  const wanted = await insertBook({ title: "Esperado", copies: 1 });
  const refused = await insertBook({ title: "Negado", copies: 1 });
  const saved = await insertBook({ title: "Guardado", copies: 1 });
  await db.insert(schema.userBookHearts).values({ userId: "reader-1", bookId: saved.id });
  const held = await insertBook({ title: "Apartado", copies: 1 });
  await insertLoan(lent.copies[0], "reader-1", { dueAt: dueDate });
  await db.insert(schema.requests).values([
    { userId: "reader-1", bookId: wanted.id },
    {
      userId: "reader-1",
      bookId: refused.id,
      status: "refused",
      refusalReason: "Solo se presta en sala",
    },
    {
      userId: "reader-1",
      bookId: held.id,
      copyId: held.copies[0].id,
      status: "set_aside",
      heldUntil,
    },
  ]);
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

describe("about page", () => {
  it("states the titles, the copies and what is available now", async () => {
    const markup = await html(AboutPage());

    expect(markup).toContain("9 títulos en 10 ejemplares");
    expect(markup).toContain("8 están disponibles hoy");
    expect(markup).toContain("Cada préstamo dura 14 días y se puede renovar una vez.");
  });
});

describe("donors page", () => {
  it("lists only donors with copies, ordered by total copies and not by their largest title", async () => {
    const markup = await html(DonorsPage());

    expect([...markup.matchAll(/Donante (\w+)/g)].map((match) => match[1])).toEqual([
      "Ancho",
      "Hondo",
    ]);
    expect(markup).not.toContain("Vacio");
    expect(markup).toContain("5 libros de esta sala fueron un regalo");
  });
});

describe("page of a donor", () => {
  const page = (id: string) => html(DonorPage({ params: Promise.resolve({ id }) }));

  it("gives the element of their number of copies and one spine for each", async () => {
    const markup = await page("donor-deep");

    expect(markup).toContain("Donó 2 libros a la Biblioteca 216");
    expect(markup).toContain("Por qué Helio");
    expect(markup).toContain('aria-label="Cuatro, ejemplar 1"');
    expect(markup).toContain('aria-label="Cuatro, ejemplar 2"');
    expect(markup).not.toContain("Uno");
  });

  it.each(["donor-empty", "nobody"])("does not exist for %s", async (id) => {
    await expect(page(id)).rejects.toThrow("NOT_FOUND");
  });
});

describe("book page for a reader", () => {
  const page = (id: string) => html(BookPage({ params: Promise.resolve({ id }) }));

  it("tells the reader who holds the only copy that they have it, until when", async () => {
    const [lent] = await (
      await getDb()
    )
      .select()
      .from(schema.books)
      .where(eq(schema.books.title, "Prestado"));

    const markup = await page(lent.id);

    expect(markup).toContain("No disponible");
    expect(markup).toContain(`Lo tienes prestado hasta el ${formatDay(dueDate)}`);
    expect(markup).not.toContain("Solicitar préstamo");
  });

  it("keeps showing a pending request after another reader took the last copy", async () => {
    const db = await getDb();
    await db.insert(schema.user).values({
      id: "reader-2",
      email: "other@example.com",
      name: "Other",
      passwordHash: "hash",
      emailVerified: true,
      createdAt: new Date(),
    });
    const book = await insertBook({ title: "Disputado", copies: 1 });
    await insertLoan(book.copies[0], "reader-2", { dueAt: dueDate });
    await db.insert(schema.requests).values({ userId: "reader-1", bookId: book.id });

    const markup = await page(book.id);

    expect(markup).toContain("No disponible");
    expect(markup).toContain("Solicitud enviada");
  });

  it("says a loan is overdue instead of promising a return on a date that has passed", async () => {
    const book = await insertBook({ title: "Atrasado", copies: 2 });
    const late = daysFromNow(-3);
    const ahead = daysFromNow(5);
    await insertLoan(book.copies[0], "reader-1", { dueAt: late });
    await insertLoan(book.copies[1], "reader-2", { dueAt: ahead });

    const markup = await page(book.id);

    expect(markup).toContain("Lo tienes prestado, vencido hace 3 días");
    expect(markup).toContain("Prestado, vencido hace 3 días");
    expect(markup).toContain(`Prestado hasta el ${formatDay(ahead)}`);
    expect(markup).not.toContain(`hasta el ${formatDay(late)}`);
  });

  it("gives the earliest return that is still ahead, not one that has passed", async () => {
    const book = await insertBook({ title: "Repartido", copies: 3 });
    const [late, later, sooner] = [-3, 9, 5].map(daysFromNow);
    await insertLoan(book.copies[0], "reader-2", { dueAt: late });
    await insertLoan(book.copies[1], "reader-2", { dueAt: later });
    await insertLoan(book.copies[2], "reader-2", { dueAt: sooner });

    expect(await page(book.id)).toContain(`Vuelve hacia el ${formatDay(sooner)}`);
  });

  it("gives no return date when every due date has passed", async () => {
    const book = await insertBook({ title: "Olvidado", copies: 1 });
    await insertLoan(book.copies[0], "reader-2", { dueAt: daysFromNow(-2) });

    const markup = await page(book.id);

    expect(markup).toContain("Prestado, sin fecha de vuelta");
    expect(markup).not.toContain("Vuelve hacia");
  });

  it("says why a title whose copies are all out of circulation is unavailable", async () => {
    const book = await insertBook({
      title: "Perdido",
      copies: [{ status: "missing" }, { status: "maintenance" }],
    });

    const markup = await page(book.id);

    expect(markup).toContain("No disponible");
    expect(markup).toContain("Ningún ejemplar está en circulación");
    expect(markup).not.toContain("Solicitar préstamo");
  });

  it("offers the request on a title with a copy on the shelf", async () => {
    const book = await insertBook({ title: "En estante", copies: 1 });

    expect(await page(book.id)).toContain("Solicitar préstamo");
  });
});

describe("my books page", () => {
  it("tells the reader to return a lent book by its due date", async () => {
    const lent = row(await html(ProfilePage()), "Prestado");

    expect(lent).toContain(`Devuélvelo hasta el ${formatDay(dueDate)}`);
  });

  it("tells the reader where and until when to collect a copy set aside for them", async () => {
    const held = row(await html(ProfilePage()), "Apartado");

    expect(held).toContain("Listo para recoger");
    expect(held).toContain(`ambiente 216 hasta el ${formatDay(heldUntil)}`);
  });

  it("reads a pending request as waiting and a rejected one with its reason", async () => {
    const markup = await html(ProfilePage());

    expect(row(markup, "Esperado")).toContain("Esperando respuesta");
    expect(row(markup, "Negado")).toContain("No aprobado");
    expect(row(markup, "Negado")).toContain("Solo se presta en sala");
    expect(row(markup, "Negado")).not.toContain("Esperando");
  });

  it("lists the saved books", async () => {
    expect(row(await html(ProfilePage()), "Guardado")).toContain("Guardado");
  });
});
