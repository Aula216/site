import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { renderEmail } from "@/lib/emails/render";
import { isoDay, limaDay } from "@/lib/lima";
import type { Message } from "@/lib/mail";
import { lastCopyDay, type Place } from "./copies";

const GUIDE = "https://github.com/Aula216/site/blob/master/docs/backups.md#when-the-copies-stop";

const inWords = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** What is wrong with the copies in a place, or null when it has the one of today or yesterday. */
async function problemOf(place: Place, now: Date) {
  try {
    const last = await lastCopyDay(place);
    if (!last) return `En ${place.name} todavía no hay ninguna copia.`;
    if (last >= isoDay(limaDay(now) - 1)) return null;
    return `En ${place.name} la última copia es del ${inWords.format(new Date(last))}.`;
  } catch (error) {
    console.error("Backup check:", error);
    return `No se pudo revisar ${place.name}.`;
  }
}

function lateCopyMessage(to: string, problems: string[]): Message {
  const notice = {
    title: "Falta una copia de seguridad de la biblioteca",
    message: `Cada madrugada se guarda una copia de los datos. ${problems.join(" ")}`,
    hint: "El sitio funciona igual. Avisa a quien lo mantiene para que revise qué pasó.",
    action: "Ver cómo se revisa",
    url: GUIDE,
  };
  return {
    to,
    subject: notice.title,
    text: `${notice.message}\n\n${notice.hint}\n\n${notice.action}: ${notice.url}`,
    html: renderEmail("notice", notice),
  };
}

/**
 * Writes to the admins when a place has no recent copy. It looks at the copies and not at the run
 * that makes them, so it also notices a run that was cut off or never started.
 */
export async function warnOfLateCopies(
  db: Database,
  places: Place[],
  send: (message: Message) => Promise<void>,
  now: Date,
) {
  const found = await Promise.all(places.map((place) => problemOf(place, now)));
  const problems = found.filter((problem) => problem !== null);
  if (problems.length === 0) return;

  const admins = await db
    .select({ email: user.email })
    .from(user)
    .where(and(eq(user.role, "admin"), isNull(user.suspendedAt)));
  await Promise.all(admins.map(({ email }) => send(lateCopyMessage(email, problems))));
}
