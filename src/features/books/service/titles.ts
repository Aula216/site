import { revalidatePath } from "next/cache";
import { listDonorOptions } from "@/features/donors/repository";
import { UserError } from "@/lib/action";
import { Err, Ok } from "@/lib/result";
import { deleteFile, getFileKey } from "@/lib/storage";
import { defaultLocation } from "../location";
import {
  allocateBookCode,
  getCategoryRef,
  isLeafCategory,
  listCategoryTree,
} from "../repository/categories";
import { listCopies } from "../repository/copies";
import { listBookImagesByBookId } from "../repository/images";
import { listLocations } from "../repository/locations";
import {
  createBookRecord,
  getBookById,
  listBooks,
  removeBookRecord,
  updateBookRecord,
} from "../repository/titles";
import type { BookFields, BookFilters, CopyFields } from "../schemas";
import type { BookDetailed, BookPage, CatalogueFacets } from "../types";

/** The unlabelled and unplaced filters are for staff; anyone else's are ignored. */
export function getBooksService(
  filters: BookFilters,
  userId?: string | null,
  staff = false,
): Promise<BookPage> {
  const allowed = staff ? filters : { ...filters, unlabelled: undefined, unplaced: undefined };
  return listBooks(allowed, userId);
}

export async function getBookByIdService(id: string, userId?: string | null) {
  const book = await getBookById(id, userId);
  if (!book) return Err("not_found");

  const [images, copies] = await Promise.all([listBookImagesByBookId(id), listCopies(id)]);

  const detailed: BookDetailed = {
    ...book,
    images,
    coverImage: images.find((img) => img.isCover) || images[0],
    copies,
  };
  return Ok(detailed);
}

export async function getFacetsService(): Promise<CatalogueFacets> {
  const [categories, donors, locations] = await Promise.all([
    listCategoryTree(),
    listDonorOptions(),
    listLocations(),
  ]);
  return { categories, donors, locations };
}

/** Deletes the title with its copies and images, or archives it when it was ever lent. */
export async function deleteBookService(bookId: string, actorId: string) {
  const images = await listBookImagesByBookId(bookId);
  const outcome = await removeBookRecord(bookId, actorId);
  if (!outcome) {
    // The change was refused; the book is read only to say why.
    if (!(await getBookById(bookId))) throw new UserError("Libro no encontrado.");
    throw new UserError("El libro tiene préstamos o solicitudes abiertas. Ciérralos primero.");
  }
  if (outcome === "deleted") {
    await Promise.all(
      images.flatMap((img) => {
        const key = getFileKey(img.imageUrl);
        return key ? [deleteFile(key)] : [];
      }),
    );
  }
  revalidatePath("/");
  return outcome;
}

async function requireLeafCategory(categoryId: string) {
  if (!(await isLeafCategory(categoryId))) {
    throw new UserError(
      "Elige una subcategoría: las categorías con subcategorías no tienen libros.",
    );
  }
}

export async function updateBookService(id: string, data: BookFields, actorId: string) {
  await requireLeafCategory(data.categoryId);
  if (!(await updateBookRecord(id, data, actorId))) throw new UserError("Libro no encontrado.");
  revalidatePath(`/books/${id}`);
  revalidatePath("/");
}

export async function createIntakeBookService(
  data: BookFields,
  copyCount: number,
  actorId: string,
) {
  await requireLeafCategory(data.categoryId);
  const code = await allocateBookCode(data.categoryId);
  if (!code) throw new UserError("Categoría no encontrada.");

  const [categoryRef, locations] = await Promise.all([
    getCategoryRef(data.categoryId),
    listLocations(),
  ]);
  if (!categoryRef) throw new UserError("Categoría no encontrada.");

  const copyAt = (number: number): CopyFields => ({
    origin: "original",
    volume: null,
    pieces: 1,
    edition: null,
    year: null,
    country: null,
    publisher: null,
    locationId: defaultLocation(locations, categoryRef, number),
    donorId: null,
    status: "present",
    condition: null,
    labelled: false,
    notes: null,
  });
  const created = await createBookRecord({ ...data, code }, copyCount, copyAt, actorId);
  revalidatePath("/");
  return { id: created.id, code, copyCode: created.copyCode, copies: copyCount };
}
