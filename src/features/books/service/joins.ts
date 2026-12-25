import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/action";
import { joinBooksRecord } from "../repository/joins";

/** Makes two titles of the catalogue one. `bookId` stays, and `repeatedId` leads to it. */
export async function joinBooksService(bookId: string, repeatedId: string, actorId: string) {
  if (bookId === repeatedId)
    throw new UserError("Elige otro libro: no se puede unir consigo mismo.");

  const outcome = await joinBooksRecord({ intoId: bookId, repeatedId }, actorId);
  if (outcome === "not_found")
    throw new UserError("Uno de los dos libros ya no está en el catálogo.");
  if (outcome === "requested_twice") {
    throw new UserError("Una persona pidió los dos libros. Atiende uno de sus pedidos primero.");
  }

  for (const id of [bookId, repeatedId]) revalidatePath(`/books/${id}`);
  revalidatePath("/");
}
