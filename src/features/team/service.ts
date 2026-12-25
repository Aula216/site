import { revalidatePath } from "next/cache";
import type { AuthUser } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";
import { UserError } from "@/lib/action";
import { deleteTeamProfileRecord, getTeamProfile, saveTeamProfileRecord } from "./repository";
import type { TeamProfile } from "./schemas";

function revalidateTeam() {
  revalidatePath("/team");
  revalidatePath("/account");
}

/** What a person can do about the page of the team. Whoever left can still edit what it says. */
export async function getTeamChoice(user: AuthUser) {
  const profile = await getTeamProfile(user.id);
  return { profile, eligible: profile !== null || can(user, "shift.take") };
}

export async function saveTeamProfileService(user: AuthUser, profile: TeamProfile) {
  const { eligible } = await getTeamChoice(user);
  if (!eligible) throw new UserError("Esta página es de quienes abren la sala.");
  await saveTeamProfileRecord(user.id, profile);
  revalidateTeam();
}

export async function leaveTeamPageService(userId: string) {
  await deleteTeamProfileRecord(userId);
  revalidateTeam();
}
