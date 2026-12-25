import { and, eq, getTableColumns, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { getDb } from "@/lib/db";
import { outer } from "@/lib/db/qualified";
import { categories } from "@/lib/db/schema";
import type { CategoryNode, CategoryRef } from "../types";

/** True when the category exists and has no subcategories: only those hold titles. */
export async function isLeafCategory(categoryId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.id, categoryId),
        sql`NOT EXISTS (SELECT 1 FROM "categories" AS "child" WHERE "child"."parent_id" = ${categoryId})`,
      ),
    )
    .limit(1);
  return row !== undefined;
}

export async function getCategoryRef(
  categoryId: string,
): Promise<Pick<CategoryRef, "code" | "parent"> | null> {
  const db = await getDb();
  const parent = alias(categories, "category_parent");
  const [row] = await db
    .select({
      code: categories.code,
      parent: {
        id: parent.id,
        code: parent.code,
        name: parent.name,
      },
    })
    .from(categories)
    .leftJoin(parent, eq(categories.parentId, parent.id))
    .where(eq(categories.id, categoryId))
    .limit(1);
  if (!row) return null;
  return {
    code: row.code,
    parent: row.parent?.id ? row.parent : null,
  };
}

export async function listCategoryTree(): Promise<CategoryNode[]> {
  const db = await getDb();
  const rows = await db
    .select({
      ...getTableColumns(categories),
      bookCount:
        sql<number>`(SELECT count(*) FROM "books" WHERE "books"."category_id" = ${outer("categories", "id")} AND "books"."archived_at" IS NULL)`.mapWith(
          Number,
        ),
    })
    .from(categories)
    .orderBy(categories.code);

  const nodes = new Map<string, CategoryNode>(
    rows.map((row) => [row.id, { ...row, children: [] }]),
  );
  const roots: CategoryNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) {
      parent.children.push(node);
      parent.bookCount += node.bookCount;
    } else roots.push(node);
  }
  return roots.sort((a, b) => a.name.localeCompare(b.name, "es"));
}

/**
 * Takes the next book number of the leaf category in one statement, so two titles added at once
 * never share a number. Returns the new book code, or null when the category is missing or has
 * subcategories. A number whose insert later fails is not reused; the gap is harmless.
 */
export async function allocateBookCode(categoryId: string) {
  const db = await getDb();
  const [row] = await db
    .update(categories)
    .set({ nextNumber: sql`${categories.nextNumber} + 1` })
    .where(
      and(
        eq(categories.id, categoryId),
        sql`NOT EXISTS (SELECT 1 FROM "categories" AS "child" WHERE "child"."parent_id" = ${categoryId})`,
      ),
    )
    .returning({ code: categories.code, number: sql<number>`"next_number" - 1`.mapWith(Number) });
  if (!row) return null;
  const separator = row.code.includes(".") ? "." : "";
  return `CA${row.code}${separator}${String(row.number).padStart(2, "0")}`;
}
