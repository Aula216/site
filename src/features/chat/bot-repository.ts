import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { recordBefore, recordEdit, type EventKind } from "@/lib/db/events";
import { bot } from "@/lib/db/schema";

export type Bot = Omit<typeof bot.$inferSelect, "id">;

/** The table never lacks its row: the migration writes it and nothing deletes it. */
const isTheRow = eq(bot.id, 1);

export async function getBot(): Promise<Bot> {
  const db = await getDb();
  const [row] = await db
    .select({
      tokenHash: bot.tokenHash,
      phone: bot.phone,
      staffGroup: bot.staffGroup,
      publicGroup: bot.publicGroup,
      lastSeenAt: bot.lastSeenAt,
    })
    .from(bot)
    .where(isTheRow);
  return row;
}

export async function setSeen(now: Date) {
  const db = await getDb();
  await db.update(bot).set({ lastSeenAt: now }).where(isTheRow);
}

/** The log says that it changed. A key and the address of a group say nothing to a person. */
export async function updateBot(
  set: Partial<Bot>,
  { actorId, kind }: { actorId: string; kind: EventKind },
) {
  const db = await getDb();
  await db.batch([
    recordBefore(db, { actorId, kind, subjectId: "bot" }, { table: bot, where: isTheRow }),
    db.update(bot).set(set).where(isTheRow),
  ]);
}

export async function updatePhone(phone: string | null, actorId: string) {
  const db = await getDb();
  await db.batch([
    recordEdit(
      db,
      { actorId, kind: "bot.phone", subjectId: "bot" },
      { table: bot, where: isTheRow, set: { phone } },
    ),
    db.update(bot).set({ phone }).where(isTheRow),
  ]);
}
