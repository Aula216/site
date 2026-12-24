import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { lastEmailAsked } from "@/features/auth/core/email-verification";
import { getSession } from "@/features/auth/protected-action";
import { VerifyEmailForm } from "./verify-email-form";

export const metadata: Metadata = { title: "Confirma tu correo" };

export default async function VerifyEmailPage() {
  const { user } = await getSession();
  if (!user) redirect("/auth/signin");
  if (user.emailVerified) redirect("/");

  return <VerifyEmailForm sentTo={(await lastEmailAsked(user.id)) ?? user.email} />;
}
