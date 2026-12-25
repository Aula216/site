import { siteConfig } from "@/config/site";

/** The code of a copy: the code of its title, a dot and its number. */
const COPY_CODE = /^[A-Z0-9]+(?:\.[A-Z0-9]+)+$/;

/**
 * What the QR on a book says. It is all upper case, which a QR stores in half the room, so its
 * squares are larger and a camera reads them from further away.
 */
export const labelLink = (code: string) => `${siteConfig.url}/C/${code}`.toUpperCase();

/**
 * The copy that a label names, or null when the text is not from the library. Only the end of the
 * link counts, so the labels still work here after the site changes its address.
 */
export function codeFromLabel(text: string) {
  const code = text.trim().toUpperCase().split("/C/").at(-1)!;
  return COPY_CODE.test(code) ? code : null;
}
