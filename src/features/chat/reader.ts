import { siteConfig } from "@/config/site";
import { UserError } from "@/lib/action";
import { limaDay } from "@/lib/lima";
import { purgePublicPages } from "@/lib/public-pages";
import { relativeDay } from "@/features/calendar/format";
import {
  createBorrowRequestService,
  getReaderActivityService,
  renewLoanService,
} from "@/features/loans/service";
import type { ReaderItem } from "@/features/loans/types";
import { oneBook } from "./catalogue";
import { addWatch } from "./repository";
import {
  bullets,
  isAnswer,
  messagesOf,
  numbered,
  paragraphs,
  say,
  type Answer,
  type Choice,
  type Member,
  type Writer,
} from "./reply";
import { linkService, unlinkService } from "./service";

const accountUrl = `${siteConfig.url}/account`;

export const NOT_LINKED = paragraphs(
  "Para eso necesito saber quién eres.",
  `Entra a ${accountUrl} con tu cuenta de la biblioteca y toca **Vincular WhatsApp**. Si no tienes cuenta, ahí mismo la creas.`,
);

type OpenLoan = Extract<ReaderItem, { status: "on_loan" }>;
const isOnLoan = (item: ReaderItem): item is OpenLoan => item.status === "on_loan";

const renewChoice = ({ book, copyCode }: OpenLoan): Choice => ({
  label: `Renovar ${book.title}`,
  message: `!renovar ${copyCode}`,
});

function describeItem(item: ReaderItem, now: Date) {
  const title = `**${item.book.title}**`;
  const when = (date: Date) => relativeDay(limaDay(date), now);
  switch (item.status) {
    case "on_loan":
      return item.dueAt < now
        ? `${title}. Vencido: devuélvelo cuanto antes`
        : `${title}. Devuélvelo hasta ${when(item.dueAt)}`;
    case "set_aside":
      return `${title}. Apartado para ti hasta ${when(item.heldUntil)}`;
    default:
      return `${title}. Pedido, falta que lo preparen`;
  }
}

export async function mine(_: string, { user, now }: Member): Promise<Answer> {
  const { current } = await getReaderActivityService(user.id, now);
  if (current.length === 0) {
    return say("No tienes libros ni pedidos. Escríbeme un título, un autor o un tema para buscar.");
  }
  const choices = current
    .filter(isOnLoan)
    .filter(({ renewable }) => renewable)
    .map(renewChoice);
  return say(
    paragraphs(
      bullets(current.map((item) => describeItem(item, now))),
      choices.length > 0 && `Responde con el número:\n${numbered(choices)}`,
    ),
    messagesOf(choices),
  );
}

export async function request(text: string, { user, now }: Member): Promise<Answer> {
  const book = await oneBook(text, "pedir");
  if (isAnswer(book)) return book;
  if (book.lendableCount === 0) {
    const choices = [{ label: "Avísame cuando vuelva", message: `!avísame ${book.code}` }];
    return say(
      paragraphs(`**${book.title}** no está disponible ahora.`, numbered(choices)),
      messagesOf(choices),
    );
  }
  await createBorrowRequestService(book.id, user.id, null, now);
  await purgePublicPages();
  return say(`Pedido: **${book.title}**. Te escribo cuando esté apartado para que lo recojas.`);
}

export async function renew(text: string, { user, now }: Member): Promise<Answer> {
  const { current } = await getReaderActivityService(user.id, now);
  const loans = current.filter(isOnLoan);
  if (loans.length === 0) throw new UserError("No tienes libros prestados.");
  const code = text.trim().toUpperCase();
  const named = loans.find(({ copyCode }) => copyCode === code);
  const loan = named ?? (loans.length === 1 && !code ? loans[0] : null);
  if (!loan) {
    const choices = loans.map(renewChoice);
    return say(
      paragraphs("¿Cuál? Responde con el número.", numbered(choices)),
      messagesOf(choices),
    );
  }
  const { due } = await renewLoanService(loan.id, user.id, now);
  await purgePublicPages();
  return say(`Renovado: **${loan.book.title}**. Devuélvelo hasta el ${due}.`);
}

export async function watch(text: string, { user }: Member): Promise<Answer> {
  const book = await oneBook(text, "avísame");
  if (isAnswer(book)) return book;
  if (book.lendableCount > 0) {
    const choices = [{ label: "Pedirlo", message: `!pedir ${book.code}` }];
    return say(
      paragraphs(`**${book.title}** ya está disponible.`, numbered(choices)),
      messagesOf(choices),
    );
  }
  await addWatch(user.id, book.id);
  return say(`Te escribo por aquí cuando vuelva **${book.title}**.`);
}

export async function link(code: string, { address, now }: Writer): Promise<Answer> {
  if (!(await linkService(address, code, now))) {
    throw new UserError(`Ese código no sirve o ya venció. Pide otro en ${accountUrl}`);
  }
  return say(
    paragraphs(
      "Listo. Este WhatsApp quedó vinculado a tu cuenta.",
      "Aquí te aviso de tus préstamos y pedidos. Con `!ayuda` ves todo lo que puedes hacer.",
    ),
  );
}

export async function unlink(_: string, { user }: Member): Promise<Answer> {
  await unlinkService(user.id);
  return say("Listo. Este WhatsApp ya no está vinculado y no te escribiré más avisos.");
}
