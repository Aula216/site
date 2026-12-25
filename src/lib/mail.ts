import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface Message {
  to: string;
  subject: string;
  text: string;
  /** The same words with the look of the library, from `renderEmail`. */
  html: string;
}

export type Sender = Pick<SendEmail, "send">;

export interface MailOptions {
  /** Defaults to the `EMAIL` binding. */
  sender?: Sender;
  production?: boolean;
}

/** `allowed_sender_addresses` in `wrangler.jsonc` refuses any other address. */
const FROM = { name: "Biblioteca 216", email: "biblioteca216@rising.sh" };

export async function sendAsLibrary(sender: Sender, message: Message): Promise<void> {
  await sender.send({ from: FROM, ...message });
}

/** Sends from a page or an action. Outside production it prints the text and sends nothing. */
export async function sendMail(message: Message, options: MailOptions = {}): Promise<void> {
  if (!(options.production ?? process.env.NODE_ENV === "production")) {
    console.log(`[email] To ${message.to}: ${message.text}`);
    return;
  }
  const sender = options.sender ?? (await getCloudflareContext({ async: true })).env.EMAIL;
  await sendAsLibrary(sender, message);
}
