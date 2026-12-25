import { revalidatePath } from "next/cache";
import { isSchoolEmail, SCHOOL_EMAIL_ONLY } from "@/features/auth/core/email";
import { UserError } from "@/lib/action";
import type { Role } from "@/lib/db/schema";
import { setUserRole, setUserSuspended, updateUserName, userExists } from "./repository";
import {
  addLibrarianRecord,
  editUnclaimedRecord,
  findByEmail,
  findUnclaimed,
  joinAccountRecord,
  turnsCollide,
} from "./unclaimed";

export async function updateUserProfileService(userId: string, name?: string) {
  const user = await updateUserName(userId, name);
  revalidatePath("/account");
  return user;
}

/** A librarian can have turns before they have an account, so the week can be planned at once. */
export async function addLibrarianService(
  actorId: string,
  person: { name: string; email: string | null },
) {
  if (person.email && (await findByEmail(person.email))) {
    throw new UserError("Ese correo ya tiene cuenta. Búscala en la lista y cámbiale el rol.");
  }
  if (person.email && !isSchoolEmail(person.email)) throw new UserError(SCHOOL_EMAIL_ONLY);
  await addLibrarianRecord(person, actorId);
  revalidatePath("/");
}

/**
 * Corrects someone who has not signed in. When a person without an address gets one that already
 * has an account, both were the same person, so the account takes their turns.
 */
export async function editPersonService(
  actorId: string,
  { userId, name, email }: { userId: string; name: string; email: string | null },
) {
  const person = await findUnclaimed(userId);
  if (!person) throw await refusal(userId, "Esa persona ya usa su cuenta, y sus datos son suyos.");

  const account = email ? await findByEmail(email) : undefined;
  if (account && account.id !== userId) {
    if (person.email !== person.id) throw new UserError("Ese correo es de otra cuenta.");
    if (await turnsCollide(userId, account.id)) {
      throw new UserError("Esa cuenta ya tiene turnos a las mismas horas. Quita los repetidos.");
    }
    await joinAccountRecord(person, account.id, actorId);
  } else if (email && email !== person.email && !isSchoolEmail(email)) {
    throw new UserError(SCHOOL_EMAIL_ONLY);
  } else if (
    !(await editUnclaimedRecord(userId, { name, email: email ?? person.email }, actorId))
  ) {
    throw new UserError("Esa persona acaba de entrar a su cuenta, y sus datos son suyos.");
  }
  revalidatePath("/");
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
