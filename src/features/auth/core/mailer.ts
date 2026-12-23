import { getCloudflareContext } from "@opennextjs/cloudflare";
import { renderEmail } from "@/lib/emails/render";
import { sendAsLibrary, type Message, type Sender } from "@/lib/mail";

interface MailOptions {
  /** Defaults to the `EMAIL` binding. */
  sender?: Sender;
  production?: boolean;
}

export function sendVerificationEmail(
  email: string,
  code: string,
  options?: MailOptions,
): Promise<void> {
  return sendCode(
    {
      to: email,
      code,
      title: "Tu código de verificación",
      intro: "Tu código de verificación es",
      ignore: "Si no creaste una cuenta en la biblioteca, ignora este correo.",
    },
    options,
  );
}

export function sendPasswordResetEmail(
  email: string,
  code: string,
  options?: MailOptions,
): Promise<void> {
  return sendCode(
    {
      to: email,
      code,
      title: "Restablece tu contraseña",
      intro: "Tu código para restablecer la contraseña es",
      ignore: "Si no lo pediste, ignora este correo. Tu contraseña sigue siendo la misma.",
    },
    options,
  );
}

interface CodeEmail {
  to: string;
  code: string;
  title: string;
  /** Reads on into the code. */
  intro: string;
  ignore: string;
}

function sendCode({ to, code, title, intro, ignore }: CodeEmail, options?: MailOptions) {
  const expiry = "Expira en 10 minutos.";
  return sendMail(
    {
      to,
      // Gmail threads equal subjects and folds the text two emails share, such as the expiry.
      subject: `${code} · ${title}`,
      text: `${intro} ${code}. ${expiry}\n\n${ignore}`,
      html: renderEmail("code", "navy", { title, intro, code, expiry, ignore }),
    },
    options,
  );
}

async function sendMail(message: Message, options: MailOptions = {}): Promise<void> {
  if (!(options.production ?? process.env.NODE_ENV === "production")) {
    console.log(`[email] To ${message.to}: ${message.text}`);
    return;
  }
  const sender = options.sender ?? (await getCloudflareContext({ async: true })).env.EMAIL;
  await sendAsLibrary(sender, message);
}
