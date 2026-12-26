import { Encrypter } from "age-encryption";

/**
 * Compresses a text and encrypts it for the owners of the public keys. The Worker has no private
 * key, so it cannot read a copy it made. `age -d` and `gunzip` bring the text back.
 */
export async function seal(text: string, recipients: readonly string[]) {
  if (recipients.length === 0) throw new Error("BACKUP_RECIPIENTS has no key to encrypt for.");
  const encrypter = new Encrypter();
  for (const recipient of recipients) encrypter.addRecipient(recipient);

  const compressed = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
  return encrypter.encrypt(new Uint8Array(await new Response(compressed).arrayBuffer()));
}
