import { encodeBase32LowerCaseNoPadding } from "@oslojs/encoding";
import { and, desc, eq, gt, ne, notExists } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  emailVerificationRequest as evTable,
  passwordResetSession as resetTable,
  user as userTable,
} from "@/lib/db/schema";
import { UserError } from "@/lib/action";
import { Ok, Err, isErr, type Result } from "@/lib/result";
import { isSchoolEmail, parseEmail, SCHOOL_EMAIL_ONLY } from "./email";
import { ExpiringTokenBucket } from "./rate-limit";
import { generateOTP } from "./otp";
import { sendVerificationEmail } from "./mailer";

export interface EmailVerificationRequest {
  id: string;
  userId: string;
  email: string;
  code: string;
  expiresAt: Date;
}

export const sendVerificationEmailBucket = new ExpiringTokenBucket("verification-send", 3, 60 * 10);

/** Wrong-code tries per account. Six digits are too few to leave unlimited. */
export const verifyEmailCodeBucket = new ExpiringTokenBucket("verification-code", 5, 60 * 10);

export async function createEmailVerificationRequest(
  userId: string,
  email: string,
): Promise<EmailVerificationRequest> {
  const db = await getDb();
  const idBytes = new Uint8Array(20);
  crypto.getRandomValues(idBytes);
  const id = encodeBase32LowerCaseNoPadding(idBytes);
  const code = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await db.insert(evTable).values({ id, userId, email, code, expiresAt });
  return { id, userId, email, code, expiresAt };
}

export async function issueEmailVerification(
  userId: string,
  email: string,
  send: typeof sendVerificationEmail = sendVerificationEmail,
): Promise<Result<EmailVerificationRequest, "mail_failed">> {
  const request = await createEmailVerificationRequest(userId, email);
  const db = await getDb();
  try {
    await send(request.email, request.code);
  } catch (error) {
    console.error("Could not send the verification email:", error);
    await db.delete(evTable).where(eq(evTable.id, request.id));
    return Err("mail_failed");
  }
  await db.delete(evTable).where(and(eq(evTable.userId, userId), ne(evTable.id, request.id)));
  return Ok(request);
}

/**
 * Sends a code to an address the person says is theirs, and returns it as stored. Nothing about the
 * account changes until the code comes back.
 */
export async function askForEmail(
  user: { id: string; email: string },
  typed: string,
  send?: typeof sendVerificationEmail,
): Promise<string> {
  const email = parseEmail(typed);
  if (!email) throw new UserError("Ese correo no es válido.");
  if (email !== user.email) {
    if (!isSchoolEmail(email)) throw new UserError(SCHOOL_EMAIL_ONLY);
    if (await isEmailTaken(email)) throw new UserError("Ese correo ya es de otra cuenta.");
  }
  if (!(await sendVerificationEmailBucket.consume(user.id))) {
    throw new UserError("Ya enviamos varios códigos. Espera unos minutos para pedir otro.");
  }

  const request = await issueEmailVerification(user.id, email, send);
  if (!request.ok) throw new UserError("No pudimos enviar el correo. Inténtalo más tarde.");
  return email;
}

const CODE_REFUSALS = {
  expired: "El código ya venció. Pide otro.",
  invalid_code: "Ese no es el código.",
  taken: "Ese correo ya es de otra cuenta.",
} as const;

/** Why the code was refused, or null when it proved the address. */
export async function enterEmailCode(userId: string, typed: string): Promise<string | null> {
  const code = typed.trim();
  if (!/^\d{6}$/.test(code)) return "El código tiene 6 dígitos.";
  if (!(await verifyEmailCodeBucket.consume(userId))) {
    return "Demasiados intentos. Espera unos minutos.";
  }

  const proven = await verifyEmailCode(userId, code);
  if (isErr(proven)) return CODE_REFUSALS[proven.error];
  await verifyEmailCodeBucket.reset(userId);
  return null;
}

/** The address the last code went to. It differs from the account's while a new one is unproven. */
export async function lastEmailAsked(userId: string): Promise<string | null> {
  const db = await getDb();
  const [last] = await db
    .select({ email: evTable.email })
    .from(evTable)
    .where(eq(evTable.userId, userId))
    .orderBy(desc(evTable.expiresAt))
    .limit(1);
  return last?.email ?? null;
}

export async function isEmailTaken(email: string): Promise<boolean> {
  const db = await getDb();
  const [found] = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.email, email));
  return found !== undefined;
}

/**
 * Takes any code sent to the account that is still valid, whichever browser it is typed in. The
 * address that got the code becomes the address of the account, which is how one is changed. It
 * ends the reset sessions, since their codes went to the old address.
 */
export async function verifyEmailCode(
  userId: string,
  code: string,
): Promise<Result<void, "expired" | "invalid_code" | "taken">> {
  const db = await getDb();
  const valid = await db
    .select({ code: evTable.code, email: evTable.email })
    .from(evTable)
    .where(and(eq(evTable.userId, userId), gt(evTable.expiresAt, new Date())));
  if (valid.length === 0) return Err("expired");

  const proven = valid.find((request) => request.code === code);
  if (!proven) return Err("invalid_code");

  const owner = db
    .select({ id: userTable.id })
    .from(userTable)
    .where(and(eq(userTable.email, proven.email), ne(userTable.id, userId)));
  const [changed] = await db.batch([
    db
      .update(userTable)
      .set({ email: proven.email, emailVerified: true })
      .where(and(eq(userTable.id, userId), notExists(owner)))
      .returning({ id: userTable.id }),
    db.delete(evTable).where(eq(evTable.userId, userId)),
    db.delete(resetTable).where(eq(resetTable.userId, userId)),
  ]);
  return changed.length > 0 ? Ok(undefined) : Err("taken");
}
