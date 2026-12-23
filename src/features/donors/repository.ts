import { getDb } from "@/lib/db";
import { books, borrowRequests, copies, donors } from "@/lib/db/schema";
import { and, desc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import type { DonorOption } from "./types";

export async function listDonorOptions(): Promise<DonorOption[]> {
  const db = await getDb();
  return db
    .select({
      id: donors.id,
      name: donors.name,
      motivation: donors.motivation,
      copyCount: sql<number>`count(${copies.id})`.mapWith(Number),
    })
    .from(donors)
    .leftJoin(copies, eq(copies.donorId, donors.id))
    .groupBy(donors.id)
    .orderBy(donors.name);
}

/** Inserts the donor unless the name exists, and returns the row either way. */
export async function ensureDonor(name: string, motivation: string | null = null) {
  const db = await getDb();
  await db.insert(donors).values({ name, motivation }).onConflictDoNothing();
  const [donor] = await db.select().from(donors).where(eq(donors.name, name)).limit(1);
  return donor;
}

export async function updateDonorRecord(
  id: string,
  data: { name: string; motivation: string | null },
) {
  const db = await getDb();
  const [donor] = await db
    .update(donors)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(donors.id, id))
    .returning({ id: donors.id, name: donors.name, motivation: donors.motivation });
  return donor;
}

export async function listDonorGifts() {
  const db = await getDb();
  const donorRows = await db
    .select({
      donorId: donors.id,
      donorName: donors.name,
      motivation: donors.motivation,
      bookId: books.id,
      bookCode: books.code,
      title: books.title,
      author: books.author,
      copyCount: sql<number>`count(${copies.id})`.mapWith(Number),
    })
    .from(donors)
    .innerJoin(copies, eq(copies.donorId, donors.id))
    .innerJoin(books, eq(copies.bookId, books.id))
    .groupBy(donors.id, books.id)
    .orderBy(
      desc(sql`sum(count(${copies.id})) over (partition by ${donors.id})`),
      donors.name,
      donors.id,
      books.title,
    );

  const donorsById = new Map<
    string,
    {
      id: string;
      name: string;
      motivation: string | null;
      copyCount: number;
      books: {
        id: string;
        code: string;
        title: string;
        author: string | null;
        copyCount: number;
      }[];
    }
  >();

  for (const row of donorRows) {
    const donor = donorsById.get(row.donorId) ?? {
      id: row.donorId,
      name: row.donorName,
      motivation: row.motivation,
      copyCount: 0,
      books: [],
    };
    donor.copyCount += row.copyCount;
    donor.books.push({
      id: row.bookId,
      code: row.bookCode,
      title: row.title,
      author: row.author,
      copyCount: row.copyCount,
    });
    donorsById.set(row.donorId, donor);
  }

  const [loans] = await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(borrowRequests)
    .innerJoin(copies, eq(borrowRequests.copyId, copies.id))
    .where(
      and(isNotNull(copies.donorId), inArray(borrowRequests.status, ["approved", "returned"])),
    );

  const donorGroups = [...donorsById.values()];

  return {
    donors: donorGroups,
    totalCopies: donorGroups.reduce((total, donor) => total + donor.copyCount, 0),
    titleCount: new Set(donorRows.map((row) => row.bookId)).size,
    loanCount: loans?.count ?? 0,
  };
}
