import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { limaMoment, parseIsoDay } from "@/lib/lima";
import {
  allowMessages,
  connectBot,
  GROUPS,
  insertPeople,
  notices,
  phoneOf,
  statusesWith,
  write,
  writeIn,
} from "@/testing/bot";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import {
  createKeyService,
  disconnectService,
  getBotStatus,
  removeGroupService,
} from "./bot-service";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const MONDAY = parseIsoDay("2027-01-04")!;
const NEW_GROUP = "new@g.us";

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  await insertPeople();
  const db = await getDb();
  await db.batch([
    db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.id, "ana")),
    db
      .insert(schema.chatAccounts)
      .values(["ana", "luis"].map((userId) => ({ userId, address: phoneOf(userId) }))),
    db.insert(schema.terms).values({ name: "Ciclo", fromDay: MONDAY - 7, untilDay: MONDAY + 100 }),
  ]);
});

afterAll(async () => {
  vi.useRealTimers();
  await testDb?.drop();
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: limaMoment(MONDAY, 9 * 60) });
  await connectBot();
});

describe("the key", () => {
  const keyIn = (settings: string) => /LIBRARY_TOKEN=(.+)/.exec(settings)![1];

  it("is asked for by every route", async () => {
    expect(await statusesWith("other")).toEqual([401, 401]);
    expect(await statusesWith("")).toEqual([401, 401]);
  });

  it("stops the one before it, and works until the bot is disconnected", async () => {
    const first = keyIn((await createKeyService("ana")).settings);
    const second = keyIn((await createKeyService("ana")).settings);
    expect(await statusesWith(first)).toEqual([401, 401]);
    expect(await statusesWith(second)).toEqual([200, 200]);

    await disconnectService("ana");
    expect(await statusesWith(second)).toEqual([401, 401]);
  });

  it("shows whether the bot is there", async () => {
    await createKeyService("ana");
    expect(await getBotStatus()).toMatchObject({ hasKey: true, connected: false });
    await connectBot();
    await notices();
    expect(await getBotStatus()).toMatchObject({ connected: true });
    vi.setSystemTime(limaMoment(MONDAY, 9 * 60 + 5));
    expect(await getBotStatus()).toMatchObject({ connected: false });
  });
});

describe("the groups", () => {
  it("are chosen by an admin, inside the group", async () => {
    expect(await writeIn(NEW_GROUP, "luis", "!grupo equipo")).toMatchObject({ ok: false });
    expect(await write("ana", "!grupo equipo")).toMatchObject({ ok: false });
    expect(await writeIn(NEW_GROUP, "luis", "!turnos")).toMatchObject({ ok: false });

    expect(await writeIn(NEW_GROUP, "ana", "!grupo equipo")).toMatchObject({ ok: true });
    expect(await writeIn(NEW_GROUP, "luis", "!turnos")).toMatchObject({ ok: true });
    expect(await writeIn(GROUPS.staff, "luis", "!turnos")).toMatchObject({ ok: false });
  });

  it("are never the same one", async () => {
    await writeIn(GROUPS.staff, "ana", "!grupo público");
    expect((await getBotStatus()).groups).toEqual({ staff: false, public: true });
    expect(await writeIn(GROUPS.staff, "luis", "!turnos")).toMatchObject({ ok: false });
  });

  it("get no notice once removed", async () => {
    await write("ana", "!abrir 12:00");
    expect((await notices("open:")).map(({ to }) => to)).toEqual([GROUPS.staff, GROUPS.public]);
    await removeGroupService("staff", "ana");
    expect((await notices("open:")).map(({ to }) => to)).toEqual([GROUPS.public]);
  });
});

it("asks somebody who writes too much to wait", async () => {
  await allowMessages(false);
  expect(await write("ana", "!horario")).toMatchObject({
    ok: false,
    text: expect.stringContaining("Espera"),
  });
});
