import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { DAY_MS, limaDay, limaMoment, parseIsoDay } from "@/lib/lima";
import { sendReminders } from "@/features/recovery/reminders";
import {
  connectBot,
  deliver,
  GROUPS,
  insertPeople,
  notices,
  phoneOf,
  write,
  writeIn,
} from "@/testing/bot";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

/** A Tuesday at noon. */
const NOON = limaMoment(parseIsoDay("2027-01-05")!, 12 * 60);

let testDb: TestDatabase;
let optics: Awaited<ReturnType<typeof insertBook>>;
let mechanics: Awaited<ReturnType<typeof insertBook>>;

beforeAll(async () => {
  testDb = await createTestDatabase();
  await connectBot();
  await insertPeople();
  optics = await insertBook({ title: "Óptica", author: "Eugene Hecht" });
  mechanics = await insertBook({ title: "Mecánica clásica", author: "Herbert Goldstein" });
  await insertBook({ title: "Mecánica cuántica", author: "David Griffiths" });
  const day = limaDay(NOON);
  await (
    await getDb()
  )
    .insert(schema.terms)
    .values({ name: "2027-0", fromDay: day - 1, untilDay: day + 30 });
});

afterAll(async () => {
  vi.useRealTimers();
  await testDb?.drop();
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOON });
  const db = await getDb();
  await db.batch([
    db.delete(schema.notices),
    db.delete(schema.bookWatches),
    db.delete(schema.loans),
    db.delete(schema.requests),
    db.delete(schema.chatAccounts),
    db.insert(schema.chatAccounts).values(
      ["ana", "lector"].map((userId) => ({
        userId,
        address: phoneOf(userId),
        linkedAt: new Date(NOON.getTime() - 30 * DAY_MS),
      })),
    ),
  ]);
});

const lendTo = (userId: string, dueAt: Date, lentAt = NOON) =>
  insertLoan(optics.copies[0], userId, { lentBy: "ana", lentAt, dueAt });

describe("somebody without an account", () => {
  it.each([
    "¿Hola, tienen algo de Hecht?",
    "optica",
    "me prestas el de optica",
    "libros del área de óptica",
    "!libro ótpica hecht",
    "!libro CATT1",
    "!óptica de Hecht",
  ])("asks for a book as they would at the desk: %s", async (text) => {
    const { ok, text: answer } = await writeIn(GROUPS.public, "nadie", text);
    expect(ok).toBe(true);
    expect(answer).toContain("Óptica");
    expect(answer).toContain("Eugene Hecht");
    expect(answer).toMatch(/disponible/i);
  });

  it("picks one of several books by its number", async () => {
    const { text, options } = await write("nadie", "mecanica");
    expect(text).toMatch(/1\. \*\*Mecánica clásica\*\*/);
    expect(options).toHaveLength(2);
    expect((await write("nadie", options[0])).text).toContain("Herbert Goldstein");
  });

  it("reads the books of an area", async () => {
    const { text, options } = await writeIn(GROUPS.public, "nadie", "!temas");
    expect(text).toContain("Test category (3)");
    expect((await writeIn(GROUPS.public, "nadie", options[0])).text).toContain("3 libros");
  });

  it("learns when a lent book should be back, and not who has it", async () => {
    await lendTo("lector", limaMoment(parseIsoDay("2027-01-06")!, 23 * 60));
    const { text } = await writeIn(GROUPS.public, "nadie", "!libro optica");
    expect(text).toContain("Debe volver mañana");
    expect(text).toContain("te avise cuando vuelva");
    expect(text).not.toContain("Para pedirlo");
    expect(text).not.toContain("Lector");
  });

  it("is told how to link an account before asking for a book", async () => {
    const answer = await write("nadie", "!pedir optica");
    expect(answer).toMatchObject({ ok: false, text: expect.stringContaining("Vincular WhatsApp") });
  });

  it.each([
    ["¿A qué hora abren?", "ambiente 216"],
    ["¿Dónde queda la biblioteca?", "ambiente 216"],
    ["¿Cuánto dura el préstamo?", "El préstamo dura"],
    ["¿Cómo hago para prestarme un libro?", "El préstamo dura"],
    ["¿Puedo sacar libros si soy de otra facultad?", "El préstamo dura"],
    ["¿Qué pasa con mis libros?", "Vincular WhatsApp"],
    ["Hola", "Soy Sam, el bot del 216"],
  ])("gets an answer to %s", async (text, expected) => {
    expect((await write("nadie", text)).text).toContain(expected);
  });

  it("is not answered when a message asks for nothing", async () => {
    expect((await write("nadie", "ok")).text).toBeNull();
  });
});

describe("a reader", () => {
  it("asks for a book and reads its state, only in private", async () => {
    expect(await writeIn(GROUPS.public, "lector", "!pedir optica")).toMatchObject({ ok: false });
    expect((await write("lector", "!pedir optica")).text).toContain("Pedido: **Óptica**");
    expect((await write("lector", "mis libros")).text).toContain("falta que lo preparen");
    expect((await write("lector", "!pedir optica")).ok).toBe(false);
  });

  it("renews the only loan", async () => {
    await lendTo("lector", new Date(NOON.getTime() + DAY_MS));
    const { options } = await write("lector", "!mis libros");
    expect((await write("lector", options[0])).text).toContain("Renovado: **Óptica**");
    expect((await write("lector", "!renovar")).text).toContain("Ya renovaste");
  });

  it("asks when to return a book in their own words", async () => {
    await lendTo("lector", new Date(NOON.getTime() + DAY_MS));
    const { text } = await write("lector", "¿cuándo tengo que devolverlo? digo, devolver el libro");
    expect(text).toContain("Devuélvelo hasta mañana");
  });

  it("hears once that a book came back", async () => {
    const loan = await lendTo("ana", new Date(NOON.getTime() + DAY_MS));
    expect((await write("lector", "!pedir optica")).options).toEqual([`!avísame ${optics.code}`]);
    expect((await write("lector", `!avísame ${optics.code}`)).ok).toBe(true);
    expect(await notices("watch:")).toEqual([]);

    expect((await write("ana", `!recibir ${optics.copies[0].code}`)).ok).toBe(true);
    const [ready] = await notices("watch:");
    expect(ready).toMatchObject({ to: phoneOf("lector"), text: expect.stringContaining("Óptica") });
    await deliver(ready.key);
    expect(await notices("watch:")).toEqual([]);
    expect(loan.outcome).toBeNull();
  });

  it("stops being written to after unlinking", async () => {
    await lendTo("lector", new Date(NOON.getTime() + DAY_MS));
    expect(await notices("lent:")).toHaveLength(1);
    expect((await write("lector", "!desvincular")).ok).toBe(true);
    expect(await notices("lent:")).toEqual([]);
  });
});

describe("the desk", () => {
  it("prepares and hands over a request, and the reader hears each step", async () => {
    await write("lector", "!pedir mecanica clasica");
    const [toPrepare] = (await write("ana", "!pendientes")).options;
    expect((await write("ana", toPrepare)).text).toContain("Apartado: **Mecánica clásica**");
    expect(await notices("aside:")).toMatchObject([{ to: phoneOf("lector") }]);

    const [toHand] = (await write("ana", "!pendientes")).options;
    expect((await write("ana", toHand)).text).toContain("Entregado: **Mecánica clásica**");
    expect(await notices("aside:")).toEqual([]);
    expect(await notices("lent:")).toMatchObject([{ to: phoneOf("lector") }]);

    expect((await write("ana", `!recibir ${mechanics.copies[0].code}`)).ok).toBe(true);
    expect(await notices("returned:")).toMatchObject([{ to: phoneOf("lector") }]);
  });

  it("offers the only copy to one of the two who wait for it", async () => {
    await write("lector", "!pedir optica");
    await write("ana", "!pedir optica");
    const { text, options } = await writeIn(GROUPS.staff, "ana", "!pendientes");
    expect(options).toEqual([`!apartar ${optics.copies[0].code}`]);
    expect(text).toContain("Pedidos sin ejemplar libre: 1");
  });

  it("names readers in private and never in the group", async () => {
    await write("lector", "!pedir optica");
    expect((await write("ana", "!pendientes")).text).toContain("Lector Uno");
    expect((await writeIn(GROUPS.staff, "ana", "!pendientes")).text).not.toContain("Lector");
  });

  it("asks which book came back unless it has the whole code", async () => {
    await lendTo("lector", new Date(NOON.getTime() + DAY_MS));
    const { text, options } = await write("ana", "!recibir optica");
    expect(text).toContain("¿Cuál volvió?");
    expect(options).toEqual([`!recibir ${optics.copies[0].code}`]);
  });

  it("lends to someone by email, only in private", async () => {
    const message = `!prestar ${optics.copies[0].code} lector@x.test`;
    expect((await writeIn(GROUPS.staff, "ana", message)).ok).toBe(false);
    expect((await write("ana", message)).text).toContain("Prestado: **Óptica** (Lector Uno)");
  });

  it("is closed to readers", async () => {
    const attempts = ["!pendientes", `!recibir ${optics.copies[0].code}`, "!abrir 14"];
    const answers = await Promise.all(attempts.map((text) => write("lector", text)));
    expect(answers.map(({ ok }) => ok)).toEqual([false, false, false]);
  });
});

describe("the date of a loan", () => {
  const dueOn = (day: string) => limaMoment(parseIsoDay(day)!, 23 * 60 + 59);
  const lentBefore = new Date(NOON.getTime() - 20 * DAY_MS);

  it.each([
    ["2027-01-07", "due_soon"],
    ["2027-01-04", "overdue"],
    ["2026-12-28", "overdue_week"],
  ])("is reminded when it is %s", async (day, kind) => {
    const { id } = await lendTo("lector", dueOn(day), lentBefore);
    await sendReminders(await getDb(), async () => {}, NOON);
    const [reminder] = await notices("due:");
    expect(reminder.key).toBe(`due:${id}:${dueOn(day).getTime()}:${kind}`);
    expect(reminder.to).toBe(phoneOf("lector"));
  });

  it("is reminded only by day", async () => {
    await lendTo("lector", dueOn("2027-01-04"), lentBefore);
    await sendReminders(await getDb(), async () => {}, NOON);
    vi.setSystemTime(limaMoment(parseIsoDay("2027-01-05")!, 8 * 60 + 59));
    expect(await notices("due:")).toEqual([]);
  });

  it("is not reminded once the book is back", async () => {
    const { id } = await lendTo("lector", dueOn("2027-01-04"), lentBefore);
    await sendReminders(await getDb(), async () => {}, NOON);
    await testDb.query(
      "UPDATE loans SET outcome = 'returned', ended_at = ?, ended_by = 'ana' WHERE id = ?",
      NOON.getTime(),
      id,
    );
    expect(await notices("due:")).toEqual([]);
  });
});
