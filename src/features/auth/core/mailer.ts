import { getCloudflareContext } from "@opennextjs/cloudflare";

interface MailOptions {
  /** Defaults to the `EMAIL` binding. */
  sender?: Pick<SendEmail, "send">;
  production?: boolean;
}

interface Message {
  to: string;
  subject: string;
  text: string;
}

/** `allowed_sender_addresses` in `wrangler.jsonc` refuses any other address. */
const FROM = { name: "Biblioteca 216", email: "biblioteca216@rising.sh" };

export function sendVerificationEmail(
  email: string,
  code: string,
  options?: MailOptions,
): Promise<void> {
  return sendMail(
    {
      to: email,
      subject: "Tu código de verificación",
      text: `Tu código de verificación es ${code}. Expira en 10 minutos.`,
    },
    options,
  );
}

export function sendPasswordResetEmail(
  email: string,
  code: string,
  options?: MailOptions,
): Promise<void> {
  return sendMail(
    {
      to: email,
      subject: "Restablece tu contraseña",
      text: `Tu código para restablecer la contraseña es ${code}. Expira en 10 minutos.`,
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
  await sender.send({ from: FROM, ...message });
}
