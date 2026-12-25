import { UserError } from "@/lib/action";
import { plainWords } from "@/features/books/words";
import { setGroupService } from "./bot-service";
import { say, type Answer, type Group, type Member } from "./reply";

const KINDS = new Map<string, Group>([
  ["equipo", "staff"],
  ["publico", "public"],
]);

const SET: Record<Group, string> = {
  staff: "Listo. Este es el grupo del equipo. Aquí aviso quién abre, los turnos y lo pendiente.",
  public: "Listo. Este es el grupo público. Aquí aviso cuándo abre la sala.",
};

/** Tells Sam what the group is for. It is said in the group, so nobody copies its address. */
export async function chooseGroup(text: string, { user, group }: Member): Promise<Answer> {
  if (group === null) throw new UserError("Escríbelo dentro del grupo.");
  const kind = KINDS.get(plainWords(text).join(""));
  if (!kind) throw new UserError("Escribe `!grupo equipo` o `!grupo público`.");
  await setGroupService(kind, group, user.id);
  return say(SET[kind]);
}
