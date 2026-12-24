import { UserError } from "@/lib/action";
import { limaDay, limaMinute } from "@/lib/lima";
import { purgePublicPages } from "@/lib/public-pages";
import { getDays, offerShiftService, takeShiftService } from "@/features/calendar/service";
import type { Shift } from "@/features/calendar/types";
import { describeShift, shiftMessage } from "./format";
import {
  isAnswer,
  messagesOf,
  numbered,
  paragraphs,
  say,
  bullets,
  type Answer,
  type Choice,
  type Member,
} from "./reply";
import { shiftsNamed } from "./shift-words";

/** As far as a weekday can name a date without doubt. */
const DAYS_NAMED = 6;
const NO_SHIFTS = "No tienes turnos en los próximos siete días.";

async function upcomingShifts(now: Date) {
  const today = limaDay(now);
  const minute = limaMinute(now);
  const days = await getDays(today, today + DAYS_NAMED);
  return days
    .flatMap(({ shifts }) => shifts)
    .filter(({ day, endsAt }) => day > today || endsAt > minute);
}

/** One choice for each hour: two people can be missing at the same one, and either turn does. */
function shiftChoices(command: string, shifts: Shift[], now: Date): Choice[] {
  const byMessage = new Map(
    shifts.map((shift) => [shiftMessage(command, shift, now), describeShift(shift, now)]),
  );
  return [...byMessage].map(([message, label]) => ({ message, label }));
}

/** The one shift the words name, or the question of which. */
function pickShift(command: string, words: string, shifts: Shift[], now: Date): Shift | Answer {
  const named = shiftsNamed(words, shifts, now);
  if (named === null) {
    throw new UserError(`Escribe el día y la hora, por ejemplo \`!${command} jueves 14:00\`.`);
  }
  const choices = shiftChoices(command, named.length > 0 ? named : shifts, now);
  if (named.length > 0 && choices.length === 1) return named[0];
  return say(
    paragraphs(
      named.length > 0
        ? "¿Cuál? Responde con el número."
        : "No encuentro ese turno. ¿Es uno de estos?",
      numbered(choices),
    ),
    messagesOf(choices),
  );
}

export async function list(_: string, { user, now }: Member): Promise<Answer> {
  const shifts = await upcomingShifts(now);
  const own = shifts.filter(({ person }) => person?.id === user.id);
  const free = shiftChoices(
    "cubro",
    shifts.filter(({ person }) => person === null),
    now,
  );
  return say(
    paragraphs(
      own.length > 0
        ? `Tus turnos:\n${bullets(own.map((shift) => describeShift(shift, now)))}`
        : NO_SHIFTS,
      free.length > 0 && `Libres. Responde con el número para cubrirlo:\n${numbered(free)}`,
    ),
    messagesOf(free),
  );
}

export async function take(words: string, { user, now }: Member): Promise<Answer> {
  const free = (await upcomingShifts(now)).filter(({ person }) => person === null);
  if (free.length === 0) throw new UserError("No hay turnos libres.");
  const shift = pickShift("cubro", words, free, now);
  if (isAnswer(shift)) return shift;
  await takeShiftService(shift, user.id, now);
  await purgePublicPages();
  return say(`Listo. El turno es tuyo: ${describeShift(shift, now)}.`);
}

export async function giveUp(words: string, { user, now }: Member): Promise<Answer> {
  const own = (await upcomingShifts(now)).filter(({ person }) => person?.id === user.id);
  if (own.length === 0) throw new UserError(NO_SHIFTS);
  const shift = pickShift("cambio", words, own, now);
  if (isAnswer(shift)) return shift;
  await offerShiftService(shift, user.id, now);
  await purgePublicPages();
  return say(`Listo. Tu turno quedó libre: ${describeShift(shift, now)}. Lo aviso en el grupo.`);
}
