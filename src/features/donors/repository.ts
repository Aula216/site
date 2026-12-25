import { getDb } from "@/lib/db";
import { recordEdit, recordEvent } from "@/lib/db/events";
import { books, categories, copies, donors, loans } from "@/lib/db/schema";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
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
export async function ensureDonor(name: string, motivation: string | null, actorId: string) {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(donors).values({ id, name, motivation }).onConflictDoNothing(),
    recordEvent(db, { actorId, kind: "donor.added", subjectId: id }),
  ]);
  const [donor] = await db.select().from(donors).where(eq(donors.name, name)).limit(1);
  return donor;
}

export async function updateDonorRecord(
  id: string,
  data: { name: string; motivation: string | null },
  actorId: string,
) {
  const db = await getDb();
  const where = eq(donors.id, id);
  const [, [donor]] = await db.batch([
    recordEdit(
      db,
      { actorId, kind: "donor.edited", subjectId: id },
      { table: donors, where, set: data },
    ),
    db
      .update(donors)
      .set({ ...data, updatedAt: new Date() })
      .where(where)
      .returning({ id: donors.id, name: donors.name, motivation: donors.motivation }),
  ]);
  return donor;
}

/** Donors with the titles they gave, most copies first. With an id, only that donor. */
async function readDonors(donorId?: string) {
  const db = await getDb();
  const donorRows = await db
    .select({
      donorId: donors.id,
      donorName: donors.name,
      motivation: donors.motivation,
      bookId: books.id,
      bookCode: books.code,
      title: books.title,
      categoryCode: categories.code,
      copyCount: sql<number>`count(${copies.id})`.mapWith(Number),
    })
    .from(donors)
    .innerJoin(copies, eq(copies.donorId, donors.id))
    .innerJoin(books, eq(copies.bookId, books.id))
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .where(and(isNull(books.archivedAt), donorId ? eq(donors.id, donorId) : undefined))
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
        categoryCode: string;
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
      categoryCode: row.categoryCode,
      copyCount: row.copyCount,
    });
    donorsById.set(row.donorId, donor);
  }

  return [...donorsById.values()];
}

export async function listDonorGifts() {
  const all = await readDonors();
  return {
    donors: all,
    totalCopies: all.reduce((total, donor) => total + donor.copyCount, 0),
  };
}

export type DonorGifts = Awaited<ReturnType<typeof listDonorGifts>>;

/** One donor and how often their copies have been lent, or null while nothing of theirs is here. */
export async function getDonorGift(donorId: string) {
  const db = await getDb();
  const [[donor], [lent]] = await Promise.all([
    readDonors(donorId),
    db
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(loans)
      .innerJoin(copies, eq(loans.copyId, copies.id))
      .where(eq(copies.donorId, donorId)),
  ]);
  return donor ? { ...donor, loanCount: lent.count } : null;
}
