import type { ContactChannel } from "@/lib/db/schema";

export const CHANNEL_LABELS: Record<ContactChannel, string> = {
  whatsapp: "WhatsApp",
  call: "Llamada",
  email: "Correo",
  in_person: "En persona",
};

/** Days late after which the coordinator decides what happens with the loan. */
export const DECIDE_AFTER_DAYS = 30;

/** Days late after which a case with nobody in charge stands out. */
export const UNATTENDED_DAYS = 7;
