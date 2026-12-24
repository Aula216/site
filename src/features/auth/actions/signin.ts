"use server";

import { redirect } from "next/navigation";
import { getClientIp } from "@/features/auth/core/client-ip";
import { parseEmail } from "@/features/auth/core/email";
import { checkPassword } from "@/features/auth/core/password-check";
import { RefillingTokenBucket } from "@/features/auth/core/rate-limit";
import { getUserFromEmail, startSession } from "@/features/auth/core/session";
import { returnPath } from "@/features/auth/return-path";
import { isErr } from "@/lib/result";

const loginIpBucket = new RefillingTokenBucket("login-ip", 20, 1);

/** The same for an unknown address, so it does not tell who has an account. */
const REFUSED =
  "El correo o la contraseña no coinciden. Si ya fallaste varias veces, espera unos minutos.";

type FormState = { error: string } | null;

export async function signInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const typedEmail = formData.get("email");
  const password = formData.get("password");
  if (typeof typedEmail !== "string" || typeof password !== "string") return { error: REFUSED };

  if (!(await loginIpBucket.consume(await getClientIp()))) {
    return { error: "Demasiados intentos. Espera un momento." };
  }

  const email = parseEmail(typedEmail);
  if (!email) return { error: "Ese correo no es válido." };

  const found = await getUserFromEmail(email);
  if (isErr(found) || !(await checkPassword(found.value, password))) return { error: REFUSED };

  await startSession(found.value.id);
  redirect(returnPath(formData.get("next")));
}
