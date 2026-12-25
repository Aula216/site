import { and, eq, isNull } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { renderEmail } from "@/lib/emails/render";
import type { Message } from "@/lib/mail";
import { checkCopies } from "./copies";

const GUIDE = "https://github.com/Aula216/site/blob/master/docs/backups.md";

const inWords = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "long",
  timeZone: "America/Lima",
});

function lateCopyMessage(to: string, last: Date | null): Message {
  const notice = {
    title: "La biblioteca no tiene una copia reciente",
    message: last
      ? `La última copia de seguridad de los datos es del ${inWords.format(last)}. Se hace una cada madrugada.`
      : "Todavía no hay ninguna copia de seguridad de los datos. Se hace una cada madrugada.",
    hint: "El sitio funciona igual. Avisa a quien lo mantiene para que revise por qué se detuvo.",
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
 * Writes to the admins when the daily copies stopped. It looks at the copies and not at the run that
 * makes them, so it also notices a run that was cut off or never started.
 */
export async function warnOfLateCopies(
  db: Database,
  copies: R2Bucket,
  send: (message: Message) => Promise<void>,
  now: Date,
) {
  const { last, late } = await checkCopies(copies, now);
  if (!late) return;

  const admins = await db
    .select({ email: user.email })
    .from(user)
    .where(and(eq(user.role, "admin"), isNull(user.suspendedAt)));
  await Promise.all(admins.map(({ email }) => send(lateCopyMessage(email, last))));
}
