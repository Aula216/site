import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { addClosureService } from "@/features/calendar/service";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import type { Message } from "@/lib/mail";
import { limaMoment, parseIsoDay } from "@/lib/lima";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import {
  bookRoomService,
  cancelBookingService,
  cancelClosedBookingsService,
  cancelOwnBookingService,
  getBookableDays,
  getBookings,
  getOwnBooking,
} from "./service";
import { freeStarts } from "./slots";

const sent = vi.hoisted((): Message[] => []);

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/mail", () => ({ sendMail: async (message: Message) => void sent.push(message) }));

/** A Monday. The room opens on Mondays from 10 to 12. */
const MONDAY = parseIsoDay("2027-01-04")!;
const now = limaMoment(MONDAY, 9 * 60);
const SLOT = { weekday: 1, startsAt: 600, endsAt: 720, userId: "ana", fromDay: MONDAY };
const first = { day: MONDAY, startsAt: 600, length: 60, people: 4 };

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    [
      ["ana", "librarian"],
      ["lector", "user"],
      ["lectora", "user"],
    ].map(([id, role]) => ({
      id,
      email: `${id}@x.test`,
      name: id,
      passwordHash: "h",
      role: role as schema.Role,
      createdAt: new Date(),
    })),
  );
});

afterAll(() => testDb.drop());

beforeEach(async () => {
  sent.length = 0;
  const db = await getDb();
  await db.batch([
    db.delete(schema.groupBookings),
    db.delete(schema.weeklySlots),
    db.delete(schema.terms),
    db.delete(schema.closures),
    db.delete(schema.events),
    db.insert(schema.weeklySlots).values(SLOT),
    db.insert(schema.terms).values({ name: "2027-I", fromDay: MONDAY, untilDay: MONDAY + 100 }),
  ]);
});

describe("the times a group can choose", () => {
  const open = [{ startsAt: 600, endsAt: 720 }];

  it.each([
    { name: "an empty hour", taken: [], length: 60, after: -1, starts: [600, 630, 660] },
    { name: "half an hour", taken: [], length: 30, after: -1, starts: [600, 630, 660, 690] },
    {
      name: "beside a group",
      taken: [{ startsAt: 600, endsAt: 660 }],
      length: 60,
      after: -1,
      starts: [660],
    },
    { name: "later today", taken: [], length: 60, after: 630, starts: [660] },
    { name: "a full morning", taken: open, length: 30, after: -1, starts: [] },
  ])("offers $name", ({ taken, length, after, starts }) => {
    expect(freeStarts({ open, taken }, length, after)).toEqual(starts);
  });

  it("offers only days on which the room opens", async () => {
    const days = await getBookableDays(now);
    expect(days.map(({ day }) => day)).toEqual([MONDAY, MONDAY + 7]);
  });
});

describe("booking the room", () => {
  it("gives it to one group at a time and one booking to each person", async () => {
    await bookRoomService(first, "lector", now);
    expect(await getOwnBooking("lector", now)).toMatchObject({
      day: MONDAY,
      startsAt: 600,
      endsAt: 660,
      people: 4,
      covered: true,
    });

    const crossed = { ...first, startsAt: 630 };
    await expect(bookRoomService(crossed, "lectora", now)).rejects.toThrow("Otro grupo");
    await expect(bookRoomService({ ...first, day: MONDAY + 7 }, "lector", now)).rejects.toThrow(
      "Ya tienes una reserva",
    );

    await bookRoomService({ ...first, startsAt: 660 }, "lectora", now);
    expect(await getBookings(MONDAY, MONDAY)).toHaveLength(2);
  });

  it("lets the person book again once the group is over", async () => {
    await bookRoomService(first, "lector", now);
    await bookRoomService({ ...first, day: MONDAY + 7 }, "lector", limaMoment(MONDAY, 11 * 60));
    expect((await getBookings(MONDAY, MONDAY + 7)).map(({ day }) => day)).toEqual([
      MONDAY,
      MONDAY + 7,
    ]);
  });

  it.each([
    { name: "a time outside the shifts", change: { startsAt: 690 }, refusal: "no abre" },
    { name: "a day without shifts", change: { day: MONDAY + 1 }, refusal: "no abre" },
    { name: "a time that passed", change: { startsAt: 480 }, refusal: "ya pasó" },
    { name: "a day too far ahead", change: { day: MONDAY + 14 }, refusal: "dos semanas" },
  ])("refuses $name", async ({ change, refusal }) => {
    await expect(bookRoomService({ ...first, ...change }, "lector", now)).rejects.toThrow(refusal);
  });
});

describe("cancelling", () => {
  it("is for the person who booked, and frees the time without a mail", async () => {
    await bookRoomService(first, "lector", now);
    const { id } = (await getOwnBooking("lector", now))!;

    await expect(cancelOwnBookingService(id, "lectora", now)).rejects.toThrow("ya estaba");
    await cancelOwnBookingService(id, "lector", now);

    expect(await getOwnBooking("lector", now)).toBeNull();
    expect(sent).toEqual([]);
    await bookRoomService(first, "lectora", now);
  });

  it("by the library tells the reader why and leaves a trace", async () => {
    await bookRoomService(first, "lector", now);
    const { id } = (await getOwnBooking("lector", now))!;

    await cancelBookingService({ bookingId: id, reason: "Hay una charla" }, "ana", now);

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: "lector@x.test" });
    expect(sent[0].text).toContain("Motivo: Hay una charla");
    const db = await getDb();
    const kinds = await db
      .select({ kind: schema.events.kind, actorId: schema.events.actorId })
      .from(schema.events);
    expect(kinds).toEqual([
      { kind: "group.booked", actorId: "lector" },
      { kind: "group.cancelled", actorId: "ana" },
    ]);
  });

  it("follows a closure, and leaves the groups of other days", async () => {
    await bookRoomService(first, "lector", now);
    await bookRoomService({ ...first, day: MONDAY + 7 }, "lectora", now);

    await addClosureService({ fromDay: MONDAY, untilDay: MONDAY, reason: "Feriado" }, "ana", now);
    await cancelClosedBookingsService("ana", now);

    expect(sent.map(({ to }) => to)).toEqual(["lector@x.test"]);
    expect(sent[0].text).toContain("Feriado");
    expect(await getOwnBooking("lectora", now)).toMatchObject({ covered: true });
  });
});

it("warns while nobody has the shift of a booking", async () => {
  await bookRoomService(first, "lector", now);
  const db = await getDb();
  await db.update(schema.weeklySlots).set({ userId: null });

  expect(await getOwnBooking("lector", now)).toMatchObject({ covered: false });
});
