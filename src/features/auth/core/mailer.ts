import { getCloudflareContext } from "@opennextjs/cloudflare";
import { siteConfig } from "@/config/site";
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
      ignore: "Si no lo pediste en la biblioteca, ignora este correo.",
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

export type AccountChange =
  | { kind: "password" }
  /** The notice goes to the old address. */
  | { kind: "email" }
  | { kind: "passkey"; device: string };

const ACCOUNT_PAGE = { action: "Ver mi cuenta", url: `${siteConfig.url}/account` };
const RESET_PAGE = {
  action: "Crear otra contraseña",
  url: `${siteConfig.url}/auth/reset-password`,
};

function describeChange(change: AccountChange) {
  switch (change.kind) {
    case "password":
      return {
        title: "Cambió tu contraseña",
        message: "La contraseña de tu cuenta en la biblioteca acaba de cambiar.",
        hint: "Si fuiste tú, no tienes que hacer nada. Si no, crea otra ahora.",
        ...RESET_PAGE,
      };
    case "email":
      return {
        title: "Cambió tu correo",
        message:
          "Tu cuenta en la biblioteca ahora usa otro correo. Con este ya no se puede entrar.",
        hint: "Si fuiste tú, no tienes que hacer nada. Si no, avísanos en el ambiente 216.",
        action: "Ver cuándo abrimos",
        url: `${siteConfig.url}/horario`,
      };
    case "passkey":
      return {
        title: "Agregaste una llave de acceso",
        message: `Ya se puede entrar a tu cuenta desde: ${change.device}. No hace falta la contraseña.`,
        hint: "Si no fuiste tú, quita esa llave y cambia tu contraseña en Mi cuenta.",
        ...ACCOUNT_PAGE,
      };
  }
}

/** Tells the owner that a way into the account changed. The change stands if the mail fails. */
export async function sendAccountNotice(
  email: string,
  change: AccountChange,
  options?: MailOptions,
): Promise<void> {
  const notice = describeChange(change);
  try {
    await sendMail(
      {
        to: email,
        subject: notice.title,
        text: `${notice.message}\n\n${notice.hint}\n\n${notice.action}: ${notice.url}`,
        html: renderEmail("notice", "navy", notice),
      },
      options,
    );
  } catch (error) {
    console.error("Could not send the account notice:", error);
  }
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
