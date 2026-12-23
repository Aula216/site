import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/action";
import { ensureDonor, updateDonorRecord } from "./repository";

export async function createDonorService(name: string, motivation: string | null = null) {
  const donor = await ensureDonor(name, motivation);
  revalidatePath("/donors");
  return { id: donor.id, name: donor.name, motivation: donor.motivation };
}

export async function updateDonorService(
  id: string,
  data: { name: string; motivation: string | null },
) {
  try {
    const donor = await updateDonorRecord(id, data);
    if (!donor) throw new UserError("Donante no encontrado.");
    revalidatePath("/");
    revalidatePath("/donors");
    return donor;
  } catch (error) {
    if (String(error).includes("donors_name_unique")) {
      throw new UserError("Ya existe un donante con ese nombre.");
    }
    throw error;
  }
}
