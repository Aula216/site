import { getDb } from "@/lib/db";
import { books, copies } from "@/lib/db/schema";
import { copyIsLendable } from "../sql";
import { eq, isNull, sql } from "drizzle-orm";
import type { LibraryCounts } from "../types";

export async function getLibraryCounts(): Promise<LibraryCounts> {
  const db = await getDb();
  const [row] = await db.all<{
    titleCount: number;
    copyCount: number;
    availableNow: number;
  }>(sql`
    SELECT
      (SELECT count(*) FROM ${books} WHERE ${isNull(books.archivedAt)}) AS "titleCount",
      count(*) AS "copyCount",
      count(*) FILTER (WHERE ${copyIsLendable}) AS "availableNow"
    FROM ${copies} INNER JOIN ${books} ON ${eq(books.id, copies.bookId)}
    WHERE ${isNull(books.archivedAt)}
  `);

  return {
    titleCount: Number(row?.titleCount ?? 0),
    copyCount: Number(row?.copyCount ?? 0),
    availableNow: Number(row?.availableNow ?? 0),
  };
}
