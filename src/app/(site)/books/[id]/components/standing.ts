import { locationLabel } from "@/features/books/labels";
import type { BookDetailed } from "@/features/books/types";
import { daysOverdue, formatDay } from "@/features/loans/format";
import type { ReaderHold } from "@/features/loans/types";

export interface Standing {
  tone: "free" | "wait" | "none";
  title: string;
  detail: string;
}

function readHold(hold: ReaderHold, now: Date): Standing {
  switch (hold.status) {
    case "on_loan": {
      const day = formatDay(hold.dueAt);
      const late = daysOverdue(hold.dueAt, now) !== null;
      return {
        tone: late ? "wait" : "free",
        title: "Lo tienes prestado",
        detail: late ? `Debías devolverlo el ${day}.` : `Devuélvelo hasta el ${day}.`,
      };
    }
    case "set_aside":
      return {
        tone: "free",
        title: "Apartado para ti",
        detail: `Recógelo en el ambiente 216 hasta el ${formatDay(hold.heldUntil)}.`,
      };
    case "waiting":
      return {
        tone: "wait",
        title: "Pedido enviado",
        detail: "Te avisaremos cuando esté listo para recoger.",
      };
  }
}

/** A due date that has passed promises nothing, so only dates still ahead say when it returns. */
function whenItReturns({ copies }: BookDetailed, now: Date) {
  const dates = copies.flatMap(({ dueDate }) => (dueDate ? [dueDate] : []));
  const [back] = dates
    .filter((date) => daysOverdue(date, now) === null)
    .sort((a, b) => a.getTime() - b.getTime());

  if (back) return `Debería volver el ${formatDay(back)}.`;
  if (dates.length > 0) return "Está prestado y todavía no lo han devuelto.";
  if (copies.some(({ held }) => held)) return "Está apartado para otra persona.";
  return "Por ahora no se puede prestar.";
}

/** What a reader needs first: whether they can take the book, and where it is or when it returns. */
export function standingOf(book: BookDetailed, hold: ReaderHold | null, now: Date): Standing {
  if (hold) return readHold(hold, now);

  const { copies, lendableCount } = book;
  if (copies.length === 0) {
    return { tone: "none", title: "Sin ejemplares", detail: "Aún no tenemos este libro." };
  }
  if (lendableCount === 0) {
    return { tone: "wait", title: "No disponible", detail: whenItReturns(book, now) };
  }

  const place = copies.find(
    ({ status, loanId, held, location }) => status === "present" && !loanId && !held && location,
  )?.location;
  return {
    tone: "free",
    title: copies.length === 1 ? "Disponible" : `${lendableCount} de ${copies.length} disponibles`,
    detail: place ? locationLabel(place) : "En el ambiente 216, sin estante asignado.",
  };
}
