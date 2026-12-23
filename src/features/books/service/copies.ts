import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/action";
import {
  allocateCopy,
  createCopyRecord,
  deleteCopyRecord,
  updateCopyRecord,
} from "../repository/copies";
import type { CopyFields } from "../schemas";

export async function addCopyService(bookId: string, data: CopyFields, actorId: string) {
  const next = await allocateCopy(bookId);
  if (!next) throw new UserError("Libro no encontrado.");

  await createCopyRecord(bookId, next.number, next.code, data, actorId);
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
  return { code: next.code };
}

export async function updateCopyService(copyId: string, data: CopyFields, actorId: string) {
  const bookId = await updateCopyRecord(copyId, data, actorId);
  if (!bookId) throw new UserError("Ejemplar no encontrado.");
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}

export async function deleteCopyService(copyId: string, actorId: string) {
  const bookId = await deleteCopyRecord(copyId, actorId);
  if (!bookId) {
    throw new UserError(
      "Este ejemplar ya se prestó o se apartó. Márcalo como extraviado en vez de borrarlo.",
    );
  }
  revalidatePath(`/books/${bookId}`);
  revalidatePath("/");
}
