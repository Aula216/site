import type { DeskBook, WaitingRequest } from "@/features/loans/types";
import { DAY_MS, endOfLimaDay } from "@/lib/lima";
import { inRoom, onLoan, type PracticeDesk } from "./desk-state";

/** Books of the library with a committed cover, so the practice looks like the real desk. */
const book = (code: string, title: string, author: string): DeskBook => ({
  id: code,
  code,
  title,
  author,
  imageUrl: `/covers/${code}.webp`,
});

const mechanics = book("CAFC11", "Mecánica Clásica", "H. Goldstein");
const optics = book("CAFG.4.02", "Óptica", "Eugene Hecht");
const conceptual = book("CAFG.0.01", "Física Conceptual", "Paul G. Hewitt");
const quantum = book("CAFQ11", "Física Cuántica", "Eisberg y Resnick");
const recreational = book("CAFG.0.08", "Física Recreativa", "Y. Perelman");

/** Nobody in particular. The domain of the addresses does not exist. */
const person = (name: string, account: string) => ({ name, email: `${account}@lectores.example` });

const lucia = person("Lucía Ramos", "lucia.ramos");
const diego = person("Diego Salas", "diego.salas");
const ana = person("Ana Torres", "ana.torres");
export const PRACTICE_READERS = [lucia, diego, ana, person("Marco Rojas", "marco.rojas")];

const daysFrom = (now: Date, days: number) => endOfLimaDay(new Date(now.getTime() + days * DAY_MS));

const quantumRequest = (now: Date): WaitingRequest => ({
  id: "pedido-cuantica",
  requestedAt: now,
  note: null,
  book: quantum,
  reader: ana,
  lendableCopies: [{ ...inRoom(quantum), number: 1, location: { cabinet: "A", shelf: 1, bay: 1 } }],
});

/** One book to lend and one to receive. */
export const quietDesk = (now: Date): PracticeDesk => ({
  copies: [inRoom(mechanics), onLoan(optics, diego, daysFrom(now, 5)), inRoom(recreational)],
  waiting: [],
  held: [],
});

/** A reader asked for a book on the site. */
export const askedDesk = (now: Date): PracticeDesk => ({
  copies: [inRoom(quantum)],
  waiting: [quantumRequest(now)],
  held: [],
});

/** A day with something in every list of Hoy. */
export const busyDesk = (now: Date): PracticeDesk => ({
  copies: [
    inRoom(quantum),
    inRoom(mechanics),
    { ...inRoom(recreational), state: "held", reader: lucia },
    onLoan(conceptual, diego, daysFrom(now, 0)),
  ],
  waiting: [quantumRequest(now)],
  held: [
    {
      id: "pedido-recreativa",
      heldUntil: daysFrom(now, 2),
      book: recreational,
      copyCode: `${recreational.code}.1`,
      reader: lucia,
    },
  ],
});
