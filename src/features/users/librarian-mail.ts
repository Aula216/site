import { eq } from "drizzle-orm";
import { siteConfig } from "@/config/site";
import { getDb } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { renderEmail } from "@/lib/emails/render";
import { type MailOptions, sendMail } from "@/lib/mail";

const START = {
  hint: "Inicia sesión con este correo y te lleva de la mano.",
  action: "Empezar",
  url: `${siteConfig.url}/bienvenida`,
};

/** Somebody registered them, so they have an account and no password. */
const CREATE_PASSWORD = {
  hint: "Primero crea tu contraseña con este correo. Después te lleva de la mano.",
  action: "Crear mi contraseña",
  url: `${siteConfig.url}/auth/reset-password?next=/bienvenida`,
};

/** Tells a new librarian that they are one and where to start. The role stands if the mail fails. */
export async function sendLibrarianWelcome(userId: string, options?: MailOptions) {
  try {
    const db = await getDb();
    const [person] = await db
      .select({ email: user.email, passwordHash: user.passwordHash })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);
    if (!person) return;

    const notice = {
      title: "Ya eres parte del 216",
      message:
        "Desde ahora atiendes la biblioteca. La bienvenida te enseña lo básico con libros de prueba, en unos minutos.",
      ...(person.passwordHash ? START : CREATE_PASSWORD),
    };
    await sendMail(
      {
        to: person.email,
        subject: notice.title,
        text: `${notice.message}\n\n${notice.hint}\n\n${notice.action}: ${notice.url}`,
        html: renderEmail("notice", notice),
      },
      options,
    );
  } catch (error) {
    console.error("Could not send the welcome of a librarian:", error);
  }
}
