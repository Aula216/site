import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { limaMoment, parseIsoDay } from "@/lib/lima";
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
import { requestCodeService, unlinkService } from "./service";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/server", () => ({ after: (work: () => Promise<void>) => work() }));

const sent = vi.hoisted(() => [] as { to: string; subject: string }[]);
vi.mock("@/lib/mail", () => ({ sendMail: async (mail: (typeof sent)[number]) => sent.push(mail) }));

/** A Monday. */
const MONDAY = parseIsoDay("2027-01-04")!;
const at = (hour: number, minute = 0, day = MONDAY) => limaMoment(day, hour * 60 + minute);

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  await connectBot();
  await insertPeople();
});

afterAll(async () => {
  vi.useRealTimers();
  await testDb?.drop();
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: at(9) });
  const db = await getDb();
  await db.batch([
    db.delete(schema.weeklySlots),
    db.delete(schema.terms),
    db.insert(schema.terms).values({ name: "Ciclo", fromDay: MONDAY - 7, untilDay: MONDAY + 100 }),
    db.delete(schema.attendance),
    db.delete(schema.notices),
    db.delete(schema.chatAccounts),
    db.delete(schema.chatCodes),
    db.delete(schema.loans),
    db.delete(schema.requests),
    db.update(schema.user).set({ suspendedAt: null }),
    db
      .insert(schema.chatAccounts)
      .values(["ana", "luis", "lector"].map((userId) => ({ userId, address: phoneOf(userId) }))),
    db.insert(schema.weeklySlots).values([
      { id: "a", weekday: 1, startsAt: 600, endsAt: 720, userId: "ana", fromDay: MONDAY - 7 },
      { id: "l", weekday: 1, startsAt: 720, endsAt: 840, userId: "luis", fromDay: MONDAY - 7 },
      { id: "free", weekday: 1, startsAt: 840, endsAt: 960, userId: null, fromDay: MONDAY - 7 },
    ]),
  ]);
});

describe("linking", () => {
  it("ties the address to whoever asked for the code, once", async () => {
    await unlinkService("ana");
    expect(await write("ana", "!turnos")).toMatchObject({ ok: false });

    const { message } = await requestCodeService("ana");
    const text = message.toLowerCase();
    expect(await writeIn(GROUPS.staff, "ana", text)).toMatchObject({ ok: false });
    expect(await write("ana", text)).toMatchObject({ ok: true });
    expect(sent).toMatchObject([{ to: "ana@x.test", subject: "Vinculaste tu WhatsApp" }]);
    expect((await write("ana", "!turnos")).text).toContain("hoy, 10:00 a 12:00");
    expect(await write("luis", text)).toMatchObject({ ok: false });
  });

  it("moves an account to a new phone", async () => {
    const { message } = await requestCodeService("ana");
    expect(await write("nuevo", message)).toMatchObject({ ok: true });
    expect(await write("nuevo", "!turnos")).toMatchObject({ ok: true });
    expect(await write("ana", "!turnos")).toMatchObject({ ok: false });
  });

  it("refuses an expired code", async () => {
    const { message } = await requestCodeService("ana");
    vi.setSystemTime(at(9, 16));
    expect(await write("nuevo", message)).toMatchObject({ ok: false });
  });
});

describe("commands of a librarian", () => {
  it("refuse a reader and a suspended librarian", async () => {
    const db = await getDb();
    expect(await write("lector", "!abrir")).toMatchObject({ ok: false });
    await db.update(schema.user).set({ suspendedAt: new Date() });
    expect(await write("ana", "!abrir")).toMatchObject({ ok: false });
    expect(await db.select().from(schema.attendance)).toEqual([]);
  });

  it("open the room until the shift ends, and close it", async () => {
    vi.setSystemTime(at(9, 50));
    expect((await write("ana", "!abrir")).text).toContain("hasta las 12:00");
    expect((await write("ana", "abrir 13")).text).toContain("hasta las 13:00");
    vi.setSystemTime(at(12));
    expect((await write("ana", "!cerrar")).text).toContain("La sala está cerrada");
    expect(await write("ana", "!cerrar")).toMatchObject({ ok: false });
  });

  it("tell whoever opens what waits, without naming a reader", async () => {
    const db = await getDb();
    const asked = await insertBook({ title: "Mecánica" });
    const lent = await insertBook({ title: "Óptica" });
    await db.insert(schema.requests).values({ userId: "lector", bookId: asked.id });
    await insertLoan(lent.copies[0], "lector", { lentBy: "ana", dueAt: at(23, 59) });
    const { text } = await write("ana", "!abrir");
    expect(text).toContain("Mecánica");
    expect(text).toContain(`Óptica (${lent.copies[0].code})`);
    expect(text).not.toContain("Lector");
  });

  it("pass a turn from one librarian to another", async () => {
    expect(await write("luis", "!cambio lunes 12")).toMatchObject({ ok: true });
    // Two turns are free now, so the bot asks which.
    const { options } = await write("ana", "!cubro");
    expect(options).toEqual(["!cubro hoy 12:00", "!cubro hoy 14:00"]);
    expect(await write("ana", options[0])).toMatchObject({ ok: true });
    expect((await write("ana", "!turnos")).text).toContain("12:00 a 14:00");
    expect((await write("luis", "!cubro hoy 12")).text).toContain("No encuentro ese turno");
  });

  it("take the only free turn without asking which", async () => {
    expect((await write("ana", "!cubro")).text).toContain("14:00 a 16:00");
  });
});

describe("notices", () => {
  it("remind each person an hour before their turn, in private, once", async () => {
    vi.setSystemTime(at(8, 59));
    expect(await notices("shift:")).toEqual([]);
    vi.setSystemTime(at(9));
    const [reminder, ...others] = await notices("shift:");
    expect(others).toEqual([]);
    expect(reminder).toMatchObject({ to: phoneOf("ana"), text: expect.stringContaining("10:00") });
    expect(await notices("shift:", [reminder.key])).toEqual([]);
    expect(await notices("shift:")).toEqual([]);
  });

  it("say the room is late after fifteen minutes, naming nobody", async () => {
    vi.setSystemTime(at(10, 14));
    expect(await notices("late:")).toEqual([]);
    vi.setSystemTime(at(10, 15));
    const [late] = await notices("late:");
    expect(late).toMatchObject({ to: GROUPS.staff, text: expect.stringContaining("10:00") });
    expect(late.text).not.toContain("Ana");
    await write("luis", "!abrir 12");
    expect(await notices("late:")).toEqual([]);
  });

  it("tell both groups that the room opened, and the public one when it closes early", async () => {
    vi.setSystemTime(at(9, 55));
    await write("ana", "!abrir");
    const opened = await notices("open:");
    expect(opened.map(({ to }) => to)).toEqual([GROUPS.staff, GROUPS.public]);
    expect(opened[0].text).toContain("Ana");
    expect(opened[1].text).toContain("hasta las 12:00");
    expect(opened[1].text).not.toContain("Ana");

    vi.setSystemTime(at(10, 5));
    await write("ana", "!cerrar");
    vi.setSystemTime(at(10, 20));
    expect(await notices("open:")).toEqual([]);
    expect(await notices("late:")).toEqual([]);
    expect(await notices("closed:")).toMatchObject([{ to: GROUPS.public }]);
  });

  it("do not repeat an opening in the group where it was written", async () => {
    vi.setSystemTime(at(9, 55));
    await writeIn(GROUPS.staff, "ana", "!abrir");
    expect((await notices("open:")).map(({ to }) => to)).toEqual([GROUPS.public]);
  });

  it("announce tomorrow in the evening, with what is missing", async () => {
    vi.setSystemTime(at(18, 59, MONDAY - 1));
    expect(await notices()).toEqual([]);
    vi.setSystemTime(at(19, 0, MONDAY - 1));
    const [{ to, text }] = await notices();
    expect(to).toBe(GROUPS.staff);
    expect(text).toContain("Ana 10:00 a 12:00 y Luis 12:00 a 14:00");
    expect(text).toContain("Falta 14:00 a 16:00");
    expect(text).toContain("!cubro mañana 14:00");
  });

  it("offer a turn someone gave up until another takes it", async () => {
    vi.setSystemTime(at(7));
    await write("luis", "!cambio hoy 12");
    expect((await notices()).map(({ key }) => key)).toEqual([`offered:l:${MONDAY}`]);
    await write("ana", "!cubro hoy 12");
    expect(await notices()).toEqual([]);
  });

  it("announce a request only while the room is open, and only what came since", async () => {
    const db = await getDb();
    const [before, after] = [
      await insertBook({ title: "Antes" }),
      await insertBook({ title: "Luego" }),
    ];
    const ask = (bookId: string) =>
      db.insert(schema.requests).values({ userId: "lector", bookId, requestedAt: new Date() });
    vi.setSystemTime(at(10));
    await ask(before.id);
    expect(await notices("request:")).toEqual([]);
    vi.setSystemTime(at(10, 5));
    await write("ana", "!abrir");
    vi.setSystemTime(at(10, 10));
    await ask(after.id);
    const found = await notices("request:");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ to: GROUPS.staff, text: expect.stringContaining("Luego") });
    expect(found[0].text).not.toContain("Lector");
  });

  it("give everyone the hours and the new books on Monday morning", async () => {
    const db = await getDb();
    const { id } = await insertBook({ title: "Recién llegado" });
    await db
      .update(schema.books)
      .set({ createdAt: at(12, 0, MONDAY - 3) })
      .where(eq(schema.books.id, id));
    vi.setSystemTime(at(7, 59));
    expect(await notices("ahead:")).toEqual([]);
    vi.setSystemTime(at(8));
    const [ahead] = await notices("ahead:");
    expect(ahead.to).toBe(GROUPS.public);
    // Nobody has the turn at 14:00, so those hours are not promised.
    expect(ahead.text).toContain("Lunes, 4 de enero: 10:00 a 14:00");
    expect(ahead.text).toContain("Recién llegado");
  });

  it("report last week on Monday, in private and only to admins", async () => {
    const db = await getDb();
    await db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.id, "luis"));
    await db.insert(schema.attendance).values({
      userId: "ana",
      arrivedAt: at(10, 0, MONDAY - 7),
      leftAt: at(12, 0, MONDAY - 7),
      expectedUntil: at(12, 0, MONDAY - 7),
      ending: "marked",
    });
    vi.setSystemTime(at(7, 59));
    expect(await notices("week:")).toEqual([]);
    vi.setSystemTime(at(8));
    const [report, ...others] = await notices("week:");
    expect(others).toEqual([]);
    expect(report.to).toBe(phoneOf("luis"));
    expect(report.text).toContain("Horario cumplido: 2\u00a0h de 4\u00a0h");
    expect(report.text).toContain("Turnos sin nadie: 1");
    await deliver(report.key);
    expect(await notices("week:")).toEqual([]);
    await db.update(schema.user).set({ role: "librarian" }).where(eq(schema.user.id, "luis"));
  });
});
