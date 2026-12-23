import { encodeBase32LowerCaseNoPadding } from "@oslojs/encoding";
import { and, eq, gt, ne } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { emailVerificationRequest as evTable, user as userTable } from "@/lib/db/schema";
import { Ok, Err, type Result } from "@/lib/result";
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

/** Takes any code sent to the account that is still valid, whichever browser it is typed in. */
export async function verifyEmailCode(
  userId: string,
  code: string,
): Promise<Result<void, "expired" | "invalid_code">> {
  const db = await getDb();
  const valid = await db
    .select({ code: evTable.code })
    .from(evTable)
    .where(and(eq(evTable.userId, userId), gt(evTable.expiresAt, new Date())));
  if (valid.length === 0) return Err("expired");
  if (!valid.some((request) => request.code === code)) return Err("invalid_code");

  await db.batch([
    db.delete(evTable).where(eq(evTable.userId, userId)),
    db.update(userTable).set({ emailVerified: true }).where(eq(userTable.id, userId)),
  ]);
  return Ok(undefined);
}
