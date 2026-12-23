"use server";

import { redirect } from "next/navigation";
import { getCurrentSession } from "@/features/auth/core/session";
import {
  verifyEmailCode,
  issueEmailVerification,
  sendVerificationEmailBucket,
  verifyEmailCodeBucket,
} from "@/features/auth/core/email-verification";
import { Ok, Err, isErr, type Result } from "@/lib/result";

type FormState = { error: string } | null;

export async function verifyEmailAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formData.get("code");
  if (typeof raw !== "string" || !/^\d{6}$/.test(raw.trim())) {
    return { error: "Código inválido." };
  }
  const code = raw.trim();

  const { session, user } = await getCurrentSession();
  if (!session) return { error: "No has iniciado sesión." };

  if (!(await verifyEmailCodeBucket.consume(user.id))) {
    return { error: "Demasiados intentos. Espera unos minutos." };
  }

  const result = await verifyEmailCode(user.id, code);
  if (isErr(result)) {
    const messages = {
      expired: "El código ha expirado. Pide otro.",
      invalid_code: "Código incorrecto.",
    } as const satisfies Record<typeof result.error, string>;
    return { error: messages[result.error] };
  }

  await verifyEmailCodeBucket.reset(user.id);
  redirect("/");
}

export async function resendVerificationEmailAction(): Promise<Result<void, string>> {
  const { user } = await getCurrentSession();
  if (!user) return Err("No has iniciado sesión.");

  if (!(await sendVerificationEmailBucket.consume(user.id))) {
    return Err("Demasiados envíos. Espera unos minutos.");
  }

  const request = await issueEmailVerification(user.id, user.email);
  if (!request.ok) return Err("No pudimos enviar el correo. Inténtalo de nuevo más tarde.");

  return Ok(undefined);
}
