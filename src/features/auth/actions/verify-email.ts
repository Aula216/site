"use server";

import { redirect } from "next/navigation";
import {
  askForEmail,
  enterEmailCode,
  lastEmailAsked,
} from "@/features/auth/core/email-verification";
import { getCurrentSession } from "@/features/auth/core/session";
import { UserError } from "@/lib/action";
import { Err, Ok, type Result } from "@/lib/result";

type FormState = { error: string } | null;

const SIGNED_OUT = "Tu sesión terminó. Inicia sesión otra vez.";

export async function verifyEmailAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await getCurrentSession();
  if (!user) return { error: SIGNED_OUT };

  const code = formData.get("code");
  const refused = await enterEmailCode(user.id, typeof code === "string" ? code : "");
  if (refused) return { error: refused };
  redirect("/");
}

/**
 * Sends another code. With `typed`, to that address, for a person who made a mistake when they
 * signed up. A verified account changes its address in Mi cuenta, where the password is asked.
 */
export async function sendVerificationCodeAction(typed?: string): Promise<Result<string, string>> {
  const { user } = await getCurrentSession();
  if (!user) return Err(SIGNED_OUT);
  if (user.emailVerified) return Err("Tu correo ya está confirmado.");

  try {
    return Ok(await askForEmail(user, typed ?? (await lastEmailAsked(user.id)) ?? user.email));
  } catch (error) {
    if (error instanceof UserError) return Err(error.message);
    throw error;
  }
}
