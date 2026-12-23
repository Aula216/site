import type { Metadata } from "next";
import { VerifyEmailForm } from "./verify-email-form";

export const metadata: Metadata = { title: "Confirma tu correo" };

export default function VerifyEmailPage() {
  return <VerifyEmailForm />;
}
