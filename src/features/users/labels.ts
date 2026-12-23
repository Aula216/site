import type { Role } from "@/lib/db/schema";

export const ROLE_LABELS: Record<Role, string> = {
  user: "Lector",
  librarian: "Bibliotecario",
  admin: "Administrador",
};
