import { UserError } from "@/lib/action";
import { limaDay } from "@/lib/lima";
import { purgePublicPages } from "@/lib/public-pages";
import { locationLabel } from "@/features/books/labels";
import { relativeDay } from "@/features/calendar/format";
import { searchDeskCopies } from "@/features/loans/repository/desk";
import { listHeldRequests, listWaitingRequests } from "@/features/loans/repository/requests";
import { DeskSearchSchema, LendCopySchema } from "@/features/loans/schemas";
import { lendCopyService, returnLoanService, setAsideService } from "@/features/loans/service";
import type { DeskCopy } from "@/features/loans/types";
import {
  messagesOf,
  numbered,
  paragraphs,
  say,
  type Answer,
  type Choice,
  type Member,
} from "./reply";
import { withTheirCopy } from "./waiting";

const READ = 50;
const LISTED = 8;

/** A name is written only where nobody else reads it. */
const named = (name: string, { place }: Member) => (place === "direct" ? ` (${name})` : "");

export async function pending(_: string, member: Member): Promise<Answer> {
  const { now } = member;
  const [waiting, held] = await Promise.all([
    listWaitingRequests(LISTED),
    listHeldRequests(now, LISTED),
  ]);
  const ready = withTheirCopy(waiting);
  const without = waiting.length - ready.length;
  const toPrepare: Choice[] = ready.map(({ book, reader, copy }) => ({
    label: `**${book.title}**${named(reader.name, member)}. ${copy.location ? `${locationLabel(copy.location)}, ` : ""}${copy.code}`,
    message: `!apartar ${copy.code}`,
  }));
  const toHand: Choice[] = held.map(({ book, reader, copyCode, heldUntil }) => ({
    label: `**${book.title}**${named(reader.name, member)}. ${copyCode}, hasta ${relativeDay(limaDay(heldUntil), now)}`,
    message: `!entregar ${copyCode}`,
  }));
  const choices = [...toPrepare, ...toHand];
  if (choices.length === 0 && without === 0) return say("No hay nada pendiente.");
  return say(
    paragraphs(
      toPrepare.length > 0 && `Por apartar:\n${numbered(toPrepare)}`,
      toHand.length > 0 && `Por entregar:\n${numbered(toHand, toPrepare.length + 1)}`,
      without > 0 && `Pedidos sin ejemplar libre: ${without}.`,
      choices.length > 0 && "Responde con el número cuando lo hayas apartado o entregado.",
    ),
    messagesOf(choices),
  );
}

const codeIn = (text: string, command: string) => {
  const code = text.trim().toUpperCase();
  if (!code)
    throw new UserError(`Escribe también el código, por ejemplo \`!${command} CAFG.1.05.1\`.`);
  return code;
};

export async function setAside(text: string, { user, now }: Member): Promise<Answer> {
  const code = codeIn(text, "apartar");
  const waiting = await listWaitingRequests(READ);
  const found = waiting
    .flatMap(({ id, book, lendableCopies }) =>
      lendableCopies.map((copy) => ({ requestId: id, book, copy })),
    )
    .find(({ copy }) => copy.code === code);
  if (!found) throw new UserError("Nadie espera ese ejemplar. Mira la lista con `!pendientes`.");
  const { heldUntil } = await setAsideService(found.requestId, found.copy.id, user.id, now);
  await purgePublicPages();
  return say(
    `Apartado: **${found.book.title}**, hasta ${relativeDay(limaDay(heldUntil), now)}. Guárdalo con los apartados.`,
  );
}

export async function handOver(text: string, member: Member): Promise<Answer> {
  const { user, now } = member;
  const code = codeIn(text, "entregar");
  const held = (await listHeldRequests(now, READ)).find(({ copyCode }) => copyCode === code);
  if (!held) throw new UserError("Ese ejemplar no está apartado. Mira la lista con `!pendientes`.");
  const { email } = held.reader;
  const lent = await lendCopyService({ code, email, newName: null }, user.id, now);
  await purgePublicPages();
  return say(`Entregado: **${lent.title}**${named(lent.reader, member)}. Vuelve el ${lent.due}.`);
}

type LentCopy = Extract<DeskCopy, { state: "on_loan" }>;

/** Only the whole code closes a loan. Other words ask which book came back. */
export async function receive(text: string, member: Member): Promise<Answer> {
  const { user, now } = member;
  const parsed = DeskSearchSchema.safeParse({ query: text });
  if (!parsed.success) {
    throw new UserError("Escribe el código o el título, por ejemplo `!recibir CAFG.1.05.1`.");
  }
  const { query } = parsed.data;
  const copies = await searchDeskCopies(query, now);
  const lent = copies.filter((copy): copy is LentCopy => copy.state === "on_loan");
  if (lent.length === 0) throw new UserError("No encuentro un préstamo abierto con eso.");

  const exact = lent.find(({ code }) => code === query.toUpperCase());
  if (!exact) {
    const choices = lent.map(({ book, code, reader }) => ({
      label: `**${book.title}** ${code}${named(reader.name, member)}`,
      message: `!recibir ${code}`,
    }));
    return say(
      paragraphs("¿Cuál volvió? Responde con el número.", numbered(choices)),
      messagesOf(choices),
    );
  }

  const { title, reader, wanted } = await returnLoanService(exact.loanId, user.id, now);
  await purgePublicPages();
  return say(
    paragraphs(
      `Recibido: **${title}**${named(reader, member)}.`,
      wanted && "Alguien lo espera: no lo guardes. Mira `!pendientes`.",
    ),
  );
}

export async function lend(text: string, member: Member): Promise<Answer> {
  const [code = "", email = "", ...name] = text.trim().split(/\s+/);
  const parsed = LendCopySchema.safeParse({ code, email, newName: name.join(" ") });
  if (!parsed.success) {
    throw new UserError(
      "Escribe el código y el correo, por ejemplo `!prestar CAFG.1.05.1 ana@unmsm.edu.pe`. Si no tiene cuenta, agrega su nombre al final.",
    );
  }
  const lent = await lendCopyService(parsed.data, member.user.id, member.now);
  await purgePublicPages();
  return say(`Prestado: **${lent.title}** (${lent.reader}). Vuelve el ${lent.due}.`);
}
