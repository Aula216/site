import { revalidatePath } from "next/cache";
import type { AuthUser } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";
import { UserError } from "@/lib/action";
import type { Figure } from "@/lib/db/schema/figure";
import {
  getTeamEntry,
  hideTeamProfileRecord,
  saveFigureRecord,
  saveTeamProfileRecord,
} from "./repository";
import type { TeamProfile } from "./schemas";

function revalidateTeam() {
  revalidatePath("/team");
  revalidatePath("/account");
}

/** What the page of the team says of a person, or null for someone it has no place for. */
export async function getTeamChoice(user: AuthUser) {
  const { known, ...entry } = await getTeamEntry(user.id);
  return known || can(user, "shift.take") ? entry : null;
}

async function requirePlace(user: AuthUser) {
  if (!(await getTeamChoice(user))) {
    throw new UserError("Solo quienes atienden la sala aparecen en esta página.");
  }
}

export async function saveTeamProfileService(user: AuthUser, profile: TeamProfile) {
  await requirePlace(user);
  await saveTeamProfileRecord(user.id, profile);
  revalidateTeam();
}

export async function saveFigureService(user: AuthUser, figure: Figure | null) {
  await requirePlace(user);
  await saveFigureRecord(user.id, figure);
  revalidateTeam();
}

export async function leaveTeamPageService(user: AuthUser) {
  await requirePlace(user);
  await hideTeamProfileRecord(user.id);
  revalidateTeam();
}
