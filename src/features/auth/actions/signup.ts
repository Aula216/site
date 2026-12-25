"use server";

import { redirect } from "next/navigation";
import { getClientIp } from "@/features/auth/core/client-ip";
import { isSchoolEmail, parseEmail, SCHOOL_EMAIL_ONLY } from "@/features/auth/core/email";
import { isEmailTaken } from "@/features/auth/core/email-verification";
import { refuseNewPassword } from "@/features/auth/core/new-password";
import { RefillingTokenBucket } from "@/features/auth/core/rate-limit";
import { registerUser } from "@/features/auth/core/registration";
import { startSession } from "@/features/auth/core/session";

const signupIpBucket = new RefillingTokenBucket("signup-ip", 3, 10);

type FormState = { error: string } | null;

export async function signUpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = formData.get("name");
  const typedEmail = formData.get("email");
  const password = formData.get("password");

  if (typeof name !== "string" || typeof typedEmail !== "string" || typeof password !== "string") {
    return { error: "Completa los tres campos." };
  }

  if (!(await signupIpBucket.consume(await getClientIp()))) {
    return { error: "Demasiados intentos. Espera un momento." };
  }

  if (!name.trim() || name.length > 100) {
    return { error: "Escribe tu nombre, con menos de 100 letras." };
  }

  const email = parseEmail(typedEmail);
  if (!email) return { error: "Ese correo no es válido." };
  if (!isSchoolEmail(email)) return { error: SCHOOL_EMAIL_ONLY };

  const refused = await refuseNewPassword(password);
  if (refused) return { error: refused };

  if (await isEmailTaken(email)) {
    return {
      error:
        "Este correo ya está registrado. Si aún no tienes contraseña, créala en «Olvidé mi contraseña».",
    };
  }

  const registered = await registerUser({ email, name: name.trim(), password });
  if (!registered.ok) {
    return { error: "No pudimos enviar el correo de verificación. Inténtalo más tarde." };
  }

  await startSession(registered.value.user.id);
  redirect("/auth/verify-email");
}
