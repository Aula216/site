/** The address in the form it is stored in, or null when it is not one. */
export function parseEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

const SCHOOL_DOMAIN = "unmsm.edu.pe";

export const SCHOOL_EMAIL_HINT = `El de San Marcos, que termina en @${SCHOOL_DOMAIN}.`;
export const SCHOOL_EMAIL_ONLY = `Usa tu correo de San Marcos, el que termina en @${SCHOOL_DOMAIN}.`;

/**
 * Whether an account may take this address. It is asked only when an account gets an address, so
 * the older accounts with another one still sign in.
 */
export function isSchoolEmail(email: string): boolean {
  return email.endsWith(`@${SCHOOL_DOMAIN}`);
}
