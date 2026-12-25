import { siteConfig } from "@/config/site";
import { formatHours, formatWeekday } from "@/features/calendar/format";
import { renderEmail } from "@/lib/emails/render";
import { sendMail } from "@/lib/mail";
import type { GroupTime } from "./types";

/** Tells a reader that the library cancelled their booking. It stays cancelled if the mail fails. */
export async function mailCancelled(
  { name, email, ...time }: GroupTime & { name: string; email: string },
  reason: string,
) {
  const when = `${formatWeekday(time.day).replace(",", "")}, ${formatHours(time)}`;
  const notice = {
    title: "Cancelamos la reserva de tu grupo",
    message: `Hola, ${name}: tu grupo ya no tiene la sala el ${when}. ${reason}`,
    hint: "Puedes reservar otra hora en la que la sala esté abierta.",
    action: "Reservar otra hora",
    url: `${siteConfig.url}/reservar`,
  };
  try {
    await sendMail({
      to: email,
      subject: notice.title,
      text: [notice.message, notice.hint, `${notice.action}: ${notice.url}`, siteConfig.name].join(
        "\n\n",
      ),
      html: renderEmail("notice", notice),
    });
  } catch (error) {
    console.error("A cancelled booking was not mailed:", error);
  }
}
