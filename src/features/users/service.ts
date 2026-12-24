import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/action";
import type { Role } from "@/lib/db/schema";
import { setUserRole, setUserSuspended, updateUserName, userExists } from "./repository";

export async function updateUserProfileService(userId: string, name?: string) {
  const user = await updateUserName(userId, name);
  revalidatePath("/account");
  return user;
}

/** The change was refused. Read the person only to say why. */
async function refusal(userId: string, otherwise: string) {
  return new UserError((await userExists(userId)) ? otherwise : "Usuario no encontrado.");
}

/** Nobody changes their own role, so an admin cannot demote themselves by a slip. */
export async function updateUserRoleService(actorId: string, userId: string, newRole: Role) {
  if (userId === actorId) throw new UserError("No puedes cambiar tu propio rol.");
  if (!(await setUserRole(actorId, userId, newRole))) {
    throw await refusal(userId, "Tiene que quedar al menos un administrador.");
  }
  revalidatePath("/");
}

export async function setUserSuspendedService(actorId: string, userId: string, suspended: boolean) {
  if (userId === actorId) throw new UserError("No puedes suspender tu propia cuenta.");
  if (!(await setUserSuspended(actorId, userId, suspended))) {
    throw await refusal(
      userId,
      suspended
        ? "Ya estaba suspendida, o es la única cuenta administradora."
        : "La cuenta no estaba suspendida.",
    );
  }
  revalidatePath("/");
}
