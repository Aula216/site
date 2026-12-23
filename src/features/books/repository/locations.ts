import { eq, getTableColumns } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { recordEdit, recordEvent } from "@/lib/db/events";
import { categories, locations } from "@/lib/db/schema";
import type { LocationFields } from "../schemas";
import type { LocationOption } from "../types";

export async function listLocations(): Promise<LocationOption[]> {
  const db = await getDb();
  return db
    .select({ ...getTableColumns(locations), categoryCode: categories.code })
    .from(locations)
    .leftJoin(categories, eq(locations.categoryId, categories.id))
    .orderBy(locations.cabinet, locations.shelf, locations.bay);
}

export async function createLocationRecord(data: LocationFields, actorId: string) {
  const db = await getDb();
  const id = crypto.randomUUID();
  const [[location]] = await db.batch([
    db
      .insert(locations)
      .values({ id, ...data })
      .returning(),
    recordEvent(db, { actorId, kind: "location.added", subjectId: id }),
  ]);
  return location;
}

export async function updateLocationRecord(id: string, data: LocationFields, actorId: string) {
  const db = await getDb();
  const where = eq(locations.id, id);
  const [, [location]] = await db.batch([
    recordEdit(
      db,
      { actorId, kind: "location.edited", subjectId: id },
      { table: locations, where, set: data },
    ),
    db
      .update(locations)
      .set({ ...data, updatedAt: new Date() })
      .where(where)
      .returning(),
  ]);
  return location;
}
