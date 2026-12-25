import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { limaMoment, parseIsoDay } from "@/lib/lima";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { listTerms } from "./repository";
import {
  addClosureService,
  addSlotService,
  addTermService,
  assignShiftService,
  correctStayService,
  endClosureService,
  endSlotService,
  getOpenDays,
  getRoomDesk,
  getSchedule,
  getWeek,
  getWeekStays,
  leaveRoomService,
  listClosuresAhead,
  offerShiftService,
  openRoomService,
  removeTermService,
  takeShiftService,
  updateTermService,
} from "./service";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

/** A Monday. */
const MONDAY = parseIsoDay("2027-01-04")!;
const at = (day: number, hour: number) => limaMoment(day, hour * 60);
const now = at(MONDAY, 9);
const TERM = { id: crypto.randomUUID(), name: "2027-I", fromDay: MONDAY, untilDay: MONDAY + 100 };

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    [
      ["ana", "librarian"],
      ["ben", "librarian"],
      ["jefa", "admin"],
      ["lector", "user"],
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
  const db = await getDb();
  await db.batch([
    db.delete(schema.weeklySlots),
    db.delete(schema.terms),
    db.insert(schema.terms).values(TERM),
    db.delete(schema.closures),
    db.delete(schema.attendance),
    db.delete(schema.events),
    db.update(schema.user).set({ suspendedAt: null }),
  ]);
});

const morning = { weekday: 1, startsAt: 600, endsAt: 720 };

async function shiftsOf(day: number) {
  const week = await getWeek(day);
  return week.find((planned) => planned.day === day)!.shifts;
}

/** Adds the Monday morning turn and returns it as the shift of this Monday. */
async function mondayShift(userId: string | null) {
  await addSlotService({ ...morning, userId }, "jefa", now);
  const [{ slotId }] = await shiftsOf(MONDAY);
  return { slotId, day: MONDAY };
}

const kinds = async () => {
  const db = await getDb();
  return (await db.select({ kind: schema.events.kind }).from(schema.events)).map((e) => e.kind);
};

describe("shifts", () => {
  it("lets one of two librarians take a shift that was offered, on that date only", async () => {
    const shift = await mondayShift("ana");
    await expect(takeShiftService(shift, "ben", now)).rejects.toThrow("ya no está libre");
    await expect(offerShiftService(shift, "ben", now)).rejects.toThrow("ya no es tuyo");

    await offerShiftService(shift, "ana", now);
    expect((await shiftsOf(MONDAY))[0].person).toBeNull();

    const taken = await Promise.allSettled([
      takeShiftService(shift, "ben", now),
      takeShiftService(shift, "jefa", now),
    ]);
    expect(taken.map(({ status }) => status).toSorted()).toEqual(["fulfilled", "rejected"]);
    expect((await shiftsOf(MONDAY + 7))[0].person?.id).toBe("ana");
    expect(await kinds()).toEqual(["week.added", "shift.changed", "shift.changed"]);
  });

  it("refuses a date the turn does not have, a past one, a closed one and a reader", async () => {
    const shift = await mondayShift(null);
    const tuesday = { ...shift, day: MONDAY + 1 };
    await expect(takeShiftService(tuesday, "ana", now)).rejects.toThrow("ya no está libre");
    const nextDay = at(MONDAY + 1, 9);
    await expect(takeShiftService(shift, "ana", nextDay)).rejects.toThrow("ya pasó");
    await expect(assignShiftService({ ...shift, userId: "lector" }, "jefa", now)).rejects.toThrow(
      "No se pudo cambiar",
    );
    await addClosureService({ fromDay: MONDAY, untilDay: MONDAY, reason: "Feriado" }, "jefa", now);
    await expect(takeShiftService(shift, "ana", now)).rejects.toThrow("ya no está libre");
  });

  it("frees the shifts of someone who is suspended, for another to take", async () => {
    const shift = await mondayShift("ana");
    const db = await getDb();
    await db.update(schema.user).set({ suspendedAt: new Date() });
    expect((await shiftsOf(MONDAY))[0].person).toBeNull();
    expect(await getOpenDays(now)).toEqual([]);

    await db.update(schema.user).set({ suspendedAt: null });
    await assignShiftService({ ...shift, userId: "ben" }, "jefa", now);
    expect((await shiftsOf(MONDAY))[0].person?.id).toBe("ben");
  });

  it("ends a turn from today on and keeps the weeks that passed", async () => {
    const { slotId } = await mondayShift("ana");
    await endSlotService(slotId, "jefa", at(MONDAY + 7, 9));
    expect(await shiftsOf(MONDAY)).toHaveLength(1);
    expect(await shiftsOf(MONDAY + 7)).toHaveLength(0);
    await expect(endSlotService(slotId, "jefa", now)).rejects.toThrow("ya no está");
  });

  it("leaves nothing of a turn removed on the day it was added, and refuses hours the person has", async () => {
    const { slotId } = await mondayShift("ana");
    await expect(addSlotService({ ...morning, userId: "ana" }, "jefa", now)).rejects.toThrow(
      "ya tiene un turno a esas horas",
    );
    const later = { ...morning, startsAt: 660, endsAt: 780, userId: "ana" };
    await expect(addSlotService(later, "jefa", now)).rejects.toThrow("ya tiene un turno");
    await endSlotService(slotId, "jefa", now);
    expect(await (await getDb()).select().from(schema.weeklySlots)).toEqual([]);
    expect(await kinds()).toEqual(["week.added", "week.ended"]);
  });
});

describe("terms", () => {
  const next = { name: "2027-II", fromDay: MONDAY + 140, untilDay: MONDAY + 240 };

  it("ends the turns with the term and tells when the next one begins", async () => {
    const shift = await mondayShift(null);
    const { name, fromDay } = TERM;
    await updateTermService(TERM.id, { name, fromDay, untilDay: MONDAY + 6 }, "jefa");
    await addTermService(next, "jefa");

    const later = { ...shift, day: MONDAY + 7 };
    await expect(takeShiftService(later, "ana", now)).rejects.toThrow("ya no está libre");
    await takeShiftService(shift, "ana", now);
    expect(await getOpenDays(now)).toEqual([MONDAY]);

    const { sign } = await getSchedule(at(MONDAY + 7, 9));
    expect(sign.openings).toEqual([]);
    expect(sign.terms).toMatchObject([{ from: at(next.fromDay, 0).getTime() }]);
    expect(await kinds()).toEqual(["week.added", "term.edited", "term.added", "shift.changed"]);
  });

  it("refuses days of another term, an end before the beginning and a wrong year", async () => {
    const crossing = { ...next, fromDay: TERM.untilDay };
    await expect(addTermService(crossing, "jefa")).rejects.toThrow("se cruzan");
    await expect(addTermService({ ...next, untilDay: MONDAY }, "jefa")).rejects.toThrow(
      "termina antes",
    );
    await expect(addTermService({ ...next, untilDay: MONDAY + 500 }, "jefa")).rejects.toThrow(
      "ocho meses",
    );

    await addTermService(next, "jefa");
    const [added] = await listTerms();
    await expect(updateTermService(added.id, crossing, "jefa")).rejects.toThrow("se cruzan");
    expect(await kinds()).toEqual(["term.added"]);
  });

  it("removes only a term that has not begun", async () => {
    await addTermService(next, "jefa");
    const [added] = await listTerms();
    await removeTermService(added.id, "jefa", now);
    await expect(removeTermService(TERM.id, "jefa", now)).rejects.toThrow("ya empezó");
    expect(await listTerms()).toEqual([TERM]);
    expect(await kinds()).toEqual(["term.added", "term.removed"]);
  });
});

describe("closures", () => {
  it("reopens from today on, and a closure that had not begun disappears", async () => {
    await mondayShift("ana");
    await addClosureService(
      { fromDay: MONDAY, untilDay: MONDAY + 13, reason: "Exámenes" },
      "jefa",
      now,
    );
    expect((await getOpenDays(now))[0]).toBe(MONDAY + 14);

    const later = at(MONDAY + 7, 9);
    const [begun] = await listClosuresAhead(later);
    await endClosureService(begun.id, "jefa", later);
    expect((await getOpenDays(later))[0]).toBe(MONDAY + 7);
    expect((await getWeek(MONDAY))[0].closedFor).toBe("Exámenes");

    await addClosureService(
      { fromDay: MONDAY + 20, untilDay: MONDAY + 21, reason: "Paro" },
      "jefa",
      later,
    );
    const [ahead] = await listClosuresAhead(later);
    await endClosureService(ahead.id, "jefa", later);
    expect(await listClosuresAhead(later)).toEqual([]);
    await expect(endClosureService(ahead.id, "jefa", later)).rejects.toThrow("ya terminó");
  });
});

describe("the room", () => {
  it("stays open until the last person leaves", async () => {
    await mondayShift("ana");
    expect(await getRoomDesk("ana", at(MONDAY, 9.75))).toMatchObject({ suggestedUntil: 720 });

    await openRoomService("ana", 12 * 60, at(MONDAY, 10));
    await openRoomService("ben", 14 * 60, at(MONDAY, 11));
    const eleven = at(MONDAY, 11.5);
    expect((await getSchedule(eleven)).sign.openUntil).toBe(at(MONDAY, 14).getTime());

    await leaveRoomService("ben", eleven);
    expect((await getSchedule(eleven)).sign.openUntil).toBe(at(MONDAY, 12).getTime());
    await leaveRoomService("ana", eleven);
    expect((await getSchedule(eleven)).sign.openUntil).toBeNull();
    await expect(leaveRoomService("ana", eleven)).rejects.toThrow("ya estaba marcada");
  });

  it("counts a second press as a new hour, not a second arrival", async () => {
    await openRoomService("ana", 12 * 60, at(MONDAY, 10));
    await openRoomService("ana", 13 * 60, at(MONDAY, 11));
    const stays = await getWeekStays(MONDAY, at(MONDAY, 11));
    expect(stays).toMatchObject([
      { arrivedAt: at(MONDAY, 10), until: at(MONDAY, 13), ending: null },
    ]);
    await expect(openRoomService("ana", 10 * 60, at(MONDAY, 11))).rejects.toThrow("ya pasó");
  });

  it("closes at the expected hour when nobody marks the exit, and an admin corrects it", async () => {
    await openRoomService("ana", 12 * 60, at(MONDAY, 10));
    const evening = at(MONDAY, 18);
    expect((await getSchedule(evening)).sign.openUntil).toBeNull();
    await expect(leaveRoomService("ana", evening)).rejects.toThrow("ya estaba marcada");

    await openRoomService("ana", 20 * 60, evening);
    const [first] = await getWeekStays(MONDAY, evening);
    expect(first).toMatchObject({ until: at(MONDAY, 12), ending: "unmarked" });

    const correction = { stayId: first.id, arrived: 10 * 60, left: 11 * 60 };
    await correctStayService(correction, "jefa", evening);
    await expect(
      correctStayService({ ...correction, left: 23 * 60 }, "jefa", evening),
    ).rejects.toThrow("todavía no llega");
    const stays = await getWeekStays(MONDAY, evening);
    expect(stays).toMatchObject([
      { until: at(MONDAY, 11), ending: "corrected" },
      { until: at(MONDAY, 20), ending: null },
    ]);
  });
});
