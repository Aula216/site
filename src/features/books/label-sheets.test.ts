import { afterAll, beforeAll, expect, it } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook } from "@/testing/fixtures";
import { sheetsOf } from "./label-sheets";
import { listLabels } from "./repository/labels";

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

it("prints a label for each copy the library has, shelf by shelf", async () => {
  const db = await getDb();
  const [second, first] = await db
    .insert(schema.locations)
    .values([2, 1].map((bay) => ({ cabinet: "A", shelf: 1, bay })))
    .returning();
  const spread = await insertBook({
    title: "Mecánica",
    copies: [{}, { locationId: second.id }, { locationId: first.id }],
  });
  const partial = await insertBook({
    title: "Óptica",
    copies: [{ locationId: first.id, status: "missing" }, { locationId: first.id }],
  });
  const archived = await insertBook({ copies: [{ locationId: first.id }] });
  await testDb.query("UPDATE books SET archived_at = 1 WHERE id = ? RETURNING id", archived.id);

  expect(sheetsOf(await listLabels())).toEqual([
    {
      id: first.id,
      name: "A, estante 1, tramo 1",
      labels: [
        { code: `${spread.code}.3`, title: "Mecánica" },
        { code: `${partial.code}.2`, title: "Óptica" },
      ],
    },
    {
      id: second.id,
      name: "A, estante 1, tramo 2",
      labels: [{ code: `${spread.code}.2`, title: "Mecánica" }],
    },
    {
      id: "none",
      name: "Sin ubicación",
      labels: [{ code: `${spread.code}.1`, title: "Mecánica" }],
    },
  ]);
});
