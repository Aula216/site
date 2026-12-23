import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/action";
import { createLocationRecord, updateLocationRecord } from "../repository/locations";
import type { LocationFields } from "../schemas";

export async function createLocationService(data: LocationFields) {
  try {
    const location = await createLocationRecord(data);
    revalidatePath("/");
    return location;
  } catch (error) {
    if (String(error).includes("locations_place_unique")) {
      throw new UserError("Ese mueble, estante y tramo ya existen.");
    }
    throw error;
  }
}

export async function updateLocationService(id: string, data: LocationFields) {
  try {
    const location = await updateLocationRecord(id, data);
    if (!location) throw new UserError("Ubicación no encontrada.");
    revalidatePath("/");
    return location;
  } catch (error) {
    if (String(error).includes("locations_place_unique")) {
      throw new UserError("Ese mueble, estante y tramo ya existen.");
    }
    throw error;
  }
}
