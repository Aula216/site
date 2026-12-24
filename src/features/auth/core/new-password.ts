import { verifyPasswordStrength } from "./password";

/** Why nobody can use this password, or null. */
export async function refuseNewPassword(password: string): Promise<string | null> {
  if (password.length < 8 || password.length > 255) {
    return "La contraseña debe tener entre 8 y 255 caracteres.";
  }
  if (!(await verifyPasswordStrength(password))) {
    return "Esa contraseña está en listas de contraseñas robadas. Elige otra.";
  }
  return null;
}
