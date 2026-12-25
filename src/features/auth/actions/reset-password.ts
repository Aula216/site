"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendAccountNotice } from "@/features/auth/core/mailer";
import { refuseNewPassword } from "@/features/auth/core/new-password";
import { claimPasswordReset, deletePasswordResetCookie } from "@/features/auth/core/password-reset";
import { startSession, updateUserPassword } from "@/features/auth/core/session";
import { returnPath } from "@/features/auth/return-path";
import { isErr } from "@/lib/result";

type FormState = { error: string } | null;

/** Signs the person in, since the code from their email and a new password prove who they are. */
export async function resetPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const code = formData.get("code");
  const password = formData.get("password");

  if (typeof code !== "string" || typeof password !== "string") {
    return { error: "Completa los dos campos." };
  }
  if (!/^\d{6}$/.test(code.trim())) return { error: "El código tiene 6 dígitos." };

  const token = (await cookies()).get("password_reset_session")?.value;
  if (!token) return { error: "El código ya venció. Pide otro." };

  const claim = await claimPasswordReset(token, code.trim());
  if (isErr(claim)) {
    return {
      error:
        claim.error === "too_many"
          ? "Demasiados intentos. Espera unos minutos."
          : "Ese no es el código, o ya venció.",
    };
  }

  const refused = await refuseNewPassword(password);
  if (refused) return { error: refused };

  const { id, email } = claim.value;
  await updateUserPassword(id, password);
  await deletePasswordResetCookie();
  await startSession(id);
  after(() => sendAccountNotice(email, { kind: "password" }));
  redirect(returnPath(formData.get("next")));
}
