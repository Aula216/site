"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { user as userTable } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  generateSessionToken,
  createSession,
  setSessionTokenCookie,
} from "@/features/auth/core/session";
import { parseEmail } from "@/features/auth/core/email";
import { verifyPasswordStrength } from "@/features/auth/core/password";
import { setEmailVerificationCookie } from "@/features/auth/core/email-verification";
import { registerUser } from "@/features/auth/core/registration";
import { RefillingTokenBucket } from "@/features/auth/core/rate-limit";
import { getClientIp } from "@/features/auth/core/client-ip";

const signupIpBucket = new RefillingTokenBucket("signup-ip", 3, 10);

type FormState = { error: string } | null;

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const db = await getDb();
  const name = formData.get("name");
  const typedEmail = formData.get("email");
  const password = formData.get("password");

  if (typeof name !== "string" || typeof typedEmail !== "string" || typeof password !== "string") {
    return { error: "Datos de formulario inválidos." };
  }

  if (!(await signupIpBucket.consume(await getClientIp()))) {
    return { error: "Demasiados intentos. Intente más tarde." };
  }

  if (!name.trim() || name.length > 100) {
    return { error: "El nombre es requerido y debe tener menos de 100 caracteres." };
  }

  const email = parseEmail(typedEmail);
  if (!email) return { error: "Correo electrónico inválido." };

  if (password.length < 8 || password.length > 255) {
    return { error: "La contraseña debe tener entre 8 y 255 caracteres." };
  }

  const strong = await verifyPasswordStrength(password);
  if (!strong) {
    return { error: "Esta contraseña ha sido comprometida en brechas de datos. Elige otra." };
  }

  const existing = await db
    .select({ id: userTable.id })
    .from(userTable)
    .where(eq(userTable.email, email))
    .limit(1);
  if (existing.length > 0) {
    return {
      error:
        "Este correo ya está registrado. Si aún no tienes contraseña, créala en «¿Olvidaste tu contraseña?».",
    };
  }

  const registered = await registerUser({ email, name: name.trim(), password });
  if (!registered.ok) {
    return { error: "No pudimos enviar el correo de verificación. Inténtalo de nuevo más tarde." };
  }
  const { user, request } = registered.value;

  const token = generateSessionToken();
  const session = await createSession(token, user.id);
  await setSessionTokenCookie(token, session.expiresAt);
  await setEmailVerificationCookie(request.id, request.expiresAt);

  redirect("/auth/verify-email");
}
