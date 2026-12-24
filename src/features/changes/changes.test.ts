import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import ChangesPage from "@/app/(staff)/admin/changes/page";
import {
  addCopyService,
  deleteCopyService,
  updateCopyService,
} from "@/features/books/service/copies";
import { createLocationService } from "@/features/books/service/locations";
import { updateLoanRulesService } from "@/features/loans/service";
import { createDonorService, updateDonorService } from "@/features/donors/service";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook } from "@/testing/fixtures";
import { getChanges } from "./service";
import type { Change } from "./types";

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ replace: () => {} }),
}));

// Session cookies need a Next.js request, so the session lookup is the only fake.
vi.mock("@/features/auth/core/session", () => ({
  getCurrentSession: async () => ({
    session: { id: "s", userId: "jefa", expiresAt: new Date(Date.now() + 60_000) },
    user: { id: "jefa", email: "jefa@x.test", name: "Jefa", emailVerified: true, role: "admin" },
  }),
}));

const everything = { area: null, who: null, page: 1 };
const blankCopy = {
  origin: "original",
  volume: null,
  pieces: 1,
  edition: null,
  year: null,
  country: null,
  publisher: null,
  locationId: null,
  donorId: null,
  status: "present",
  condition: null,
  labelled: true,
  notes: null,
} as const;

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    ["Jefa", "Ana", "Lector"].map((name) => ({
      id: name.toLowerCase(),
      email: `${name}@x.test`,
      name,
      passwordHash: "h",
      createdAt: new Date(),
    })),
  );
}, 120_000);

afterAll(() => testDb?.drop());

beforeEach(async () => {
  await (await getDb()).delete(schema.events);
});

const sentence = ({ who, did, subject }: Change) =>
  [who, did, subject?.label].filter(Boolean).join(" ");

const valuesOf = ({ values }: Change) =>
  values.map(({ label, before, after }) => [
    label,
    ...(before === undefined ? [] : [before]),
    after,
  ]);

describe("the change log", () => {
  it("says who changed what, with names instead of ids and both values of an edit", async () => {
    const book = await insertBook({ title: "Óptica", copies: 1 });
    const place = await createLocationService(
      { cabinet: "A", shelf: 2, bay: 3, categoryId: null, holds: "primary" },
      "jefa",
    );
    const edited = {
      ...blankCopy,
      locationId: place.id,
      status: "missing",
      labelled: false,
    } as const;
    await updateCopyService(book.copies[0].id, edited, "ana");
    await updateLoanRulesService({ loanDays: 0, holdDays: 2, renewable: true }, "jefa");

    const { changes, total } = await getChanges(everything);

    expect(total).toBe(3);
    expect(changes.map(sentence)).toEqual([
      "Jefa cambió las reglas de préstamo",
      `Ana editó el ejemplar ${book.copies[0].code} de Óptica`,
      "Jefa agregó la ubicación A, estante 2, tramo 3",
    ]);
    expect(valuesOf(changes[0])).toEqual([["Días de préstamo", "14 días", "0 días"]]);
    expect(valuesOf(changes[1])).toEqual([
      ["Ubicación", "Sin ubicación", "A, estante 2, tramo 3"],
      ["Estado", "En estante", "Extraviado"],
      ["Rotulado", "Sí", "No"],
    ]);
  });

  it("keeps the name of what was deleted, in its earlier changes too", async () => {
    const book = await insertBook({ title: "Ondas", copies: 1 });
    await addCopyService(book.id, blankCopy, "ana");
    const [{ subjectId }] = await (await getDb()).select().from(schema.events);
    await deleteCopyService(subjectId, "ana");

    const { changes } = await getChanges(everything);
    const code = changes[0].subject?.label;

    expect(code).toMatch(/\.\d+$/);
    expect(changes.map(sentence)).toEqual([
      `Ana eliminó el ejemplar ${code}`,
      `Ana agregó el ejemplar ${code}`,
    ]);
  });

  it("reads events logged before they had values", async () => {
    const db = await getDb();
    await db.insert(schema.events).values([
      {
        actorId: "ana",
        kind: "room.arrived",
        subjectId: "ana",
        detail: "2026-12-23T15:00:00.000Z",
      },
      { actorId: null, kind: "loan.returned", subjectId: "gone" },
    ]);

    const { changes } = await getChanges(everything);

    expect(changes.map(sentence)).toEqual([
      "El sitio recibió la devolución de algo que ya no existe",
      "Ana llegó a la sala",
    ]);
    expect(changes.flatMap(valuesOf)).toEqual([]);
  });

  it("filters by area and person, and offers only people who change things as staff", async () => {
    const donor = await createDonorService("Donante", null, "ana");
    await updateDonorService(donor.id, { name: "Donante", motivation: "Gracias" }, "jefa");
    await updateLoanRulesService({ loanDays: 7, holdDays: 2, renewable: true }, "jefa");
    const db = await getDb();
    await db
      .insert(schema.events)
      .values({ actorId: "lector", kind: "loan.renewed", subjectId: "loan" });

    const byJefa = await getChanges({ area: "catalogo", who: "jefa", page: 1 });

    expect(byJefa.changes.map(sentence)).toEqual(["Jefa editó al donante Donante"]);
    expect(valuesOf(byJefa.changes[0])).toEqual([["Mensaje", "vacío", "Gracias"]]);
    expect(byJefa.people.map((person) => person.name)).toEqual(["Ana", "Jefa"]);
  });

  it("splits a long log into pages that keep the filters", async () => {
    const db = await getDb();
    const many = Array.from({ length: 17 }, () => ({
      actorId: "ana",
      kind: "room.left",
      subjectId: "ana",
    }));
    await db.batch([
      db.insert(schema.events).values(many),
      db.insert(schema.events).values(many),
      db.insert(schema.events).values(many),
    ]);

    const page = async (query: Record<string, string>) =>
      renderToStaticMarkup(await ChangesPage({ searchParams: Promise.resolve(query) }));

    const first = await page({ area: "turnos" });
    expect(first).toContain("1–50 de 51");
    expect(first).toContain("/admin/changes?area=turnos&amp;page=2");
    expect(await page({ area: "turnos", page: "2" })).toContain("51–51 de 51");
    // A bad value shows the whole log, and an empty result has a way out.
    expect(await page({ area: "nada", page: "x" })).toContain("1–50 de 51");
    expect(await page({ area: "personas" })).toContain("Ver todo");
  });
});
