export interface Message {
  to: string;
  subject: string;
  text: string;
  /** The same words with the look of the library, from `renderEmail`. */
  html: string;
}

export type Sender = Pick<SendEmail, "send">;

/** `allowed_sender_addresses` in `wrangler.jsonc` refuses any other address. */
const FROM = { name: "Biblioteca 216", email: "biblioteca216@rising.sh" };

export async function sendAsLibrary(sender: Sender, message: Message): Promise<void> {
  await sender.send({ from: FROM, ...message });
}
