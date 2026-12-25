import { describe, expect, it } from "vitest";
import type { BookDetailed } from "@/features/books/types";
import { standingOf } from "./standing";

const NOW = new Date("2026-10-15T17:00:00Z");
const AHEAD = new Date("2026-10-20T17:00:00Z");
const PAST = new Date("2026-10-10T17:00:00Z");

type Copy = Partial<BookDetailed["copies"][number]>;

const shelved = {
  status: "present",
  location: { id: "l", cabinet: "Mueble A", shelf: 2, bay: 1 },
} as Copy;
const lent = (dueDate: Date): Copy => ({ ...shelved, loanId: "loan", dueDate });

function book(lendableCount: number, ...copies: Copy[]) {
  return { lendableCount, copies } as BookDetailed;
}

describe("what the page says about taking a book home", () => {
  it.each([
    ["a copy on its shelf", book(1, shelved), "Disponible", "Mueble A, estante 2, tramo 1"],
    [
      "a copy with no place",
      book(1, { status: "present", location: null }),
      "Disponible",
      "En el ambiente 216, sin estante asignado.",
    ],
    [
      "some copies lent",
      book(1, lent(AHEAD), shelved),
      "1 de 2 disponibles",
      "Mueble A, estante 2, tramo 1",
    ],
    ["all lent", book(0, lent(PAST), lent(AHEAD)), "No disponible", /^Vuelve hacia el 20 oct/],
    ["all late", book(0, lent(PAST)), "No disponible", /aún no tiene fecha de vuelta/],
    ["one set aside", book(0, { ...shelved, held: true }), "No disponible", /para otra persona/],
    ["one missing", book(0, { status: "missing" }), "No disponible", /no está en circulación/],
    ["no copy", book(0), "Sin ejemplares", "Aún no tenemos este libro."],
  ])("%s", (_case, title, says, detail) => {
    const standing = standingOf(title, null, NOW);
    expect(standing.title).toBe(says);
    expect(standing.detail).toMatch(detail);
  });

  it("tells a reader about their own copy before the others", () => {
    const title = book(1, lent(AHEAD), shelved);
    const own = (dueAt: Date) => standingOf(title, { status: "on_loan", dueAt }, NOW);

    expect(own(AHEAD)).toMatchObject({ title: "Lo tienes prestado", tone: "free" });
    expect(own(AHEAD).detail).toMatch(/^Devuélvelo hasta el 20 oct/);
    expect(own(PAST).detail).toMatch(/^Debías devolverlo el 10 oct/);
    expect(standingOf(title, { status: "waiting" }, NOW).title).toBe("Solicitud enviada");
  });
});
