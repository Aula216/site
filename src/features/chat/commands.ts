import { siteConfig } from "@/config/site";
import { UNEXPECTED_ERROR, UserError } from "@/lib/action";
import { endOfLimaDay, limaDay, limaMinute } from "@/lib/lima";
import { purgePublicPages } from "@/lib/public-pages";
import { refusal } from "@/features/auth/protected-action";
import type { AuthUser } from "@/features/auth/core/session";
import { locationLabel } from "@/features/books/labels";
import { formatMinute } from "@/features/calendar/format";
import {
  getDays,
  getRoomDesk,
  leaveRoomService,
  offerShiftService,
  openRoomService,
  takeShiftService,
} from "@/features/calendar/service";
import type { Shift } from "@/features/calendar/types";
import { listLoansDueBetween } from "@/features/loans/repository/loans";
import { listWaitingRequests } from "@/features/loans/repository/requests";
import { describeShift, shiftCommand } from "./format";
import { getUserByAddress } from "./repository";
import { linkService } from "./service";
import { parseHour, shiftsNamed } from "./shift-words";

/** As far as a weekday can name a date without doubt. */
const DAYS_NAMED = 6;
const LISTED = 5;

/** What the bot says back. A refusal carries the reason. */
export interface Reply {
  ok: boolean;
  text: string;
}

type Command = (args: string, user: AuthUser, now: Date) => Promise<string>;

async function upcomingShifts(now: Date) {
  const today = limaDay(now);
  const minute = limaMinute(now);
  const days = await getDays(today, today + DAYS_NAMED);
  return days
    .flatMap(({ shifts }) => shifts)
    .filter(({ day, endsAt }) => day > today || endsAt > minute);
}

const bullets = (lines: string[]) => lines.map((line) => `- ${line}`).join("\n");

/** What waits for whoever has just opened: no reader is named, since a group reads it. */
async function openingSummary(now: Date) {
  const [waiting, due] = await Promise.all([
    listWaitingRequests(LISTED + 1),
    listLoansDueBetween(now, endOfLimaDay(now), LISTED + 1),
  ]);
  const section = (title: string, lines: string[]) =>
    lines.length === 0
      ? []
      : [`${title}\n${bullets(lines.slice(0, LISTED))}${lines.length > LISTED ? "\n- y más" : ""}`];
  const parts = [
    ...section(
      "Por preparar:",
      waiting.map(({ book, lendableCopies: [copy] }) =>
        copy?.location ? `${book.title}. ${locationLabel(copy.location)}` : book.title,
      ),
    ),
    ...section(
      "Se devuelven hoy:",
      due.map(({ book, copy }) => `${book.title} (${copy.code})`),
    ),
  ];
  return parts.length > 0 ? [...parts, `${siteConfig.url}/hoy`] : ["No hay nada pendiente."];
}

/** The one shift the words name, or a refusal that shows what to write for each. */
function pickShift(name: string, words: string, shifts: Shift[], none: string, now: Date) {
  const named = shiftsNamed(words, shifts, now);
  if (named === null) {
    throw new UserError(`Escribe el día y la hora, por ejemplo \`!${name} jueves 14:00\`.`);
  }
  if (named.length === 1) return named[0];
  if (shifts.length === 0) throw new UserError(none);
  const options = [
    ...new Set((named.length > 0 ? named : shifts).map((s) => shiftCommand(name, s, now))),
  ];
  // Two people can be missing at the same hour. Either turn does.
  if (named.length > 0 && options.length === 1) return named[0];
  throw new UserError(
    `${named.length > 0 ? "¿Cuál?" : "No encuentro ese turno."} Escribe uno de estos:\n${bullets(options)}`,
  );
}

const commands: Record<string, Command> = {
  async abrir(args, user, now) {
    const until = args.trim()
      ? parseHour(args.trim())
      : (await getRoomDesk(user.id, now)).suggestedUntil;
    if (until === null || until >= 24 * 60) {
      throw new UserError("Escribe hasta qué hora te quedas, por ejemplo `!abrir 14:00`.");
    }
    await openRoomService(user.id, until, now);
    await purgePublicPages();
    return [`Sala abierta hasta las ${formatMinute(until)}.`, ...(await openingSummary(now))].join(
      "\n\n",
    );
  },

  async cerrar(_, user, now) {
    await leaveRoomService(user.id, now);
    await purgePublicPages();
    const { present } = await getRoomDesk(user.id, now);
    return present.length > 0
      ? "Salida marcada. La sala sigue abierta, porque queda alguien más."
      : "Salida marcada. La sala está cerrada.";
  },

  async turnos(_, user, now) {
    const shifts = await upcomingShifts(now);
    const own = shifts.filter(({ person }) => person?.id === user.id);
    const free = shifts.filter(({ person }) => person === null);
    return [
      own.length > 0
        ? `Tus turnos:\n${bullets(own.map((shift) => describeShift(shift, now)))}`
        : "No tienes turnos en los próximos siete días.",
      ...(free.length > 0
        ? [
            `Libres:\n${bullets(free.map((s) => `${describeShift(s, now)}: ${shiftCommand("cubro", s, now)}`))}`,
          ]
        : []),
    ].join("\n\n");
  },

  async cubro(args, user, now) {
    const free = (await upcomingShifts(now)).filter(({ person }) => person === null);
    const shift = pickShift("cubro", args, free, "No hay turnos libres.", now);
    await takeShiftService(shift, user.id, now);
    await purgePublicPages();
    return `Listo. El turno es tuyo: ${describeShift(shift, now)}.`;
  },

  async cambio(args, user, now) {
    const own = (await upcomingShifts(now)).filter(({ person }) => person?.id === user.id);
    const none = "No tienes turnos en los próximos siete días.";
    const shift = pickShift("cambio", args, own, none, now);
    await offerShiftService(shift, user.id, now);
    await purgePublicPages();
    return `Listo. Tu turno quedó libre: ${describeShift(shift, now)}. Lo aviso en el grupo.`;
  },
};

const NOT_LINKED = `No sé quién eres todavía. En ${siteConfig.url}/profile, abre Cuenta y toca Vincular WhatsApp.`;

async function run(address: string, name: string, args: string, now: Date) {
  if (name === "vincular") {
    if (!(await linkService(address, args, now))) {
      throw new UserError(
        `Ese código no sirve o ya venció. Pide otro en ${siteConfig.url}/profile`,
      );
    }
    return "Listo. Este WhatsApp quedó vinculado a tu cuenta. Escribe `!turnos` para ver los tuyos.";
  }
  const command = Object.hasOwn(commands, name) ? commands[name] : null;
  if (!command) throw new UserError("No conozco esa orden.");
  const user = await getUserByAddress(address);
  if (!user) throw new UserError(NOT_LINKED);
  const refused = refusal(user, "shift.take");
  if (refused) throw new UserError(refused.message);
  return command(args, user, now);
}

/** Runs a command as the person linked to the address, with that person's permissions. */
export async function runCommand(
  { from, command, args }: { from: string; command: string; args: string },
  now = new Date(),
): Promise<Reply> {
  try {
    return { ok: true, text: await run(from, command, args, now) };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, text: error.message };
    console.error(`Bot command ${command} failed:`, error);
    return { ok: false, text: UNEXPECTED_ERROR };
  }
}
