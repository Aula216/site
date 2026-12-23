import { eq, getTableColumns } from "drizzle-orm";
import { getDb } from "@/lib/db";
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

export async function createLocationRecord(data: LocationFields) {
  const db = await getDb();
  const [location] = await db
    .insert(locations)
    .values({ id: crypto.randomUUID(), ...data })
    .returning();
  return location;
}

export async function updateLocationRecord(id: string, data: LocationFields) {
  const db = await getDb();
  const [location] = await db
    .update(locations)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(locations.id, id))
    .returning();
  return location;
}
