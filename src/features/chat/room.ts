import { UserError } from "@/lib/action";
import { endOfLimaDay, limaDay } from "@/lib/lima";
import { purgePublicPages } from "@/lib/public-pages";
import { locationLabel } from "@/features/books/labels";
import { capitalize, formatMinute, formatWeekday } from "@/features/calendar/format";
import { listStays } from "@/features/calendar/repository";
import {
  getRoomDesk,
  getSchedule,
  leaveRoomService,
  openRoomService,
} from "@/features/calendar/service";
import { isInTerm, readSign } from "@/features/calendar/sign";
import { listLoansDueBetween } from "@/features/loans/repository/loans";
import { listWaitingRequests } from "@/features/loans/repository/requests";
import { getLoanRules } from "@/features/loans/repository/rules";
import { listHours } from "./format";
import { openingKeyNow } from "./notices/opening";
import { bullets, paragraphs, say, type Answer, type Member, type Writer } from "./reply";
import { markSent } from "./repository";
import { parseHour } from "./shift-words";
import { withTheirCopy } from "./waiting";

const DAYS_SHOWN = 7;
const LISTED = 5;
const WHERE = "Estamos en el ambiente 216, Facultad de Ciencias Físicas.";

/** The hours of the coming week, one line for each day that opens or is closed for a reason. */
export async function weekHours(now: Date) {
  const { days } = await getSchedule(now);
  return days.slice(0, DAYS_SHOWN).flatMap(({ day, inTerm, closedFor, hours: openAt }) => {
    if (!inTerm) return [];
    const name = capitalize(formatWeekday(day));
    if (closedFor) return [`${name}: cerrado (${closedFor})`];
    return openAt.length > 0 ? [`${name}: ${listHours(openAt)}`] : [];
  });
}

export async function hours({ now }: Writer): Promise<Answer> {
  const [{ sign }, week] = await Promise.all([getSchedule(now), weekHours(now)]);
  const state = readSign(sign, now);
  const missing = isInTerm(sign.terms, now) && "Todavía no hay turnos publicados para esta semana.";
  return say(
    paragraphs(
      state ? `${state.text}.` : "La sala está cerrada ahora.",
      week.length > 0 ? bullets(week) : missing,
      WHERE,
    ),
  );
}

export const where = () => say(`${WHERE} Con \`!horario\` ves cuándo abre.`);

const daysLabel = (days: number) => (days === 1 ? "1 día" : `${days} días`);

export async function rules(): Promise<Answer> {
  const { loanDays, holdDays, renewable } = await getLoanRules();
  return say(
    paragraphs(
      bullets([
        "Pide un libro por aquí, en la página o en la sala.",
        `Si lo pides antes, te lo apartamos ${daysLabel(holdDays)} de atención.`,
        loanDays === 0 ? "Se devuelve el mismo día." : `El préstamo dura ${daysLabel(loanDays)}.`,
        renewable && loanDays > 0
          ? "Puedes renovarlo una vez, si nadie más lo espera."
          : "Los préstamos no se renuevan.",
        "Si tienes un libro vencido, no puedes pedir otro.",
      ]),
      WHERE,
    ),
  );
}

/** What waits for whoever has just opened: no reader is named, since a group reads it. */
async function openingSummary(now: Date) {
  const [waiting, due] = await Promise.all([
    listWaitingRequests(LISTED + 1),
    listLoansDueBetween(now, endOfLimaDay(now), LISTED + 1),
  ]);
  const section = (title: string, lines: string[]) =>
    lines.length > 0 &&
    `${title}\n${bullets(lines.slice(0, LISTED))}${lines.length > LISTED ? "\n- y más" : ""}`;
  const toPrepare = section(
    "Por preparar:",
    withTheirCopy(waiting).map(({ book, copy }) =>
      copy.location ? `${book.title}. ${locationLabel(copy.location)}` : book.title,
    ),
  );
  const toReceive = section(
    "Se devuelven hoy:",
    due.map(({ book, copy }) => `${book.title} (${copy.code})`),
  );
  if (!toPrepare && !toReceive) return "No hay nada pendiente.";
  return paragraphs(toPrepare, toReceive, toPrepare && "Para apartarlos: `!pendientes`");
}

/** The group where somebody opened the room has just read it, so the bot does not announce it. */
async function settleOpeningNotice(group: "staff" | "public", now: Date) {
  const today = limaDay(now);
  const key = openingKeyNow(group, await listStays(today, today, now));
  if (key) await markSent(key);
}

export async function open(text: string, { user, place, now }: Member): Promise<Answer> {
  const until = text.trim()
    ? parseHour(text.trim())
    : (await getRoomDesk(user.id, now)).suggestedUntil;
  if (until === null || until >= 24 * 60) {
    throw new UserError("Escribe hasta qué hora te quedas, por ejemplo `!abrir 14:00`.");
  }
  await openRoomService(user.id, until, now);
  await purgePublicPages();
  if (place !== "direct") await settleOpeningNotice(place, now);
  return say(
    paragraphs(
      `Sala abierta hasta las ${formatMinute(until)}.`,
      place !== "public" && (await openingSummary(now)),
    ),
  );
}

export async function close(_: string, { user, now }: Member): Promise<Answer> {
  await leaveRoomService(user.id, now);
  await purgePublicPages();
  const { present } = await getRoomDesk(user.id, now);
  return say(
    present.length > 0
      ? "Salida marcada. La sala sigue abierta, porque queda alguien más."
      : "Salida marcada. La sala está cerrada.",
  );
}
