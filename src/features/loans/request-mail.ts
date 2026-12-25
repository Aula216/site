import { sendMail } from "@/lib/mail";
import { bookMessage, mailDay, OPENING_HOURS } from "./book-mail";
import { getDecidedRequest } from "./repository/requests";

type DecidedRequest = NonNullable<Awaited<ReturnType<typeof getDecidedRequest>>>;

function decisionMessage(request: DecidedRequest) {
  if (request.refusalReason !== null) {
    return bookMessage(request, {
      subject: "No pudimos prestarte el libro",
      state: "Pedido rechazado",
      message: `Motivo: ${request.refusalReason}`,
      hint: "Puedes buscar otro libro en el catálogo.",
      action: "Ver el catálogo",
      path: "/",
    });
  }
  return bookMessage(request, {
    subject: "Tu libro está listo",
    state: `Apartado para ti hasta el ${mailDay(request.heldUntil!)}`,
    message: "Recógelo en el ambiente 216. Después de ese día, otra persona podrá pedirlo.",
    hint: "Antes de venir, mira a qué hora abrimos.",
    ...OPENING_HOURS,
  });
}

/** Tells the reader what became of their request. The decision stands if the mail fails. */
export async function mailDecision(requestId: string) {
  try {
    const request = await getDecidedRequest(requestId);
    if (request) await sendMail(decisionMessage(request));
  } catch (error) {
    console.error(`The decision on request ${requestId} was not mailed:`, error);
  }
}
