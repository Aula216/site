import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/action";
import { deleteFile, fileExists, getFileKey, getFileUrl, uploadFile } from "@/lib/storage";
import {
  addBookImageRecord,
  deleteBookImageRecord,
  getBookImageById,
  setCoverImageRecord,
} from "../repository/images";
import { getBookById } from "../repository/titles";
import { IMAGE_EXTENSIONS } from "../schemas";

/** `prefix` ends in a slash. The name comes from the file type, never from the client's file name. */
function newImageKey(prefix: string, file: File) {
  return `${prefix}${crypto.randomUUID()}.${IMAGE_EXTENSIONS[file.type]}`;
}

export async function uploadBookImageService(file: File) {
  const fileName = newImageKey("book-images/", file);
  await uploadFile(fileName, file, file.type);
  return { url: getFileUrl(fileName) };
}

export async function deleteBookImageService(imageId: string, bookId: string, actorId: string) {
  const img = await getBookImageById(imageId, bookId);
  if (!img) throw new UserError("Imagen no encontrada.");

  await deleteBookImageRecord(imageId, bookId, actorId);

  const key = getFileKey(img.imageUrl);
  if (key) {
    try {
      await deleteFile(key);
    } catch (error) {
      console.error("Error deleting file from R2:", error);
    }
  }

  revalidatePath(`/books/${bookId}`);
}

export async function setCoverImageService(imageId: string, bookId: string, actorId: string) {
  if (!(await getBookImageById(imageId, bookId))) throw new UserError("Imagen no encontrada.");

  await setCoverImageRecord(imageId, bookId, actorId);
  revalidatePath(`/books/${bookId}`);
}

export async function addBookImageService(
  input: { bookId: string; imageUrl: string; isCover: boolean; displayOrder: number },
  actorId: string,
) {
  const key = getFileKey(input.imageUrl);
  if (!key || !(await fileExists(key))) throw new UserError("La imagen no se ha subido.");
  if (!(await getBookById(input.bookId))) throw new UserError("Libro no encontrado.");

  if (!(await addBookImageRecord(input, actorId))) {
    throw new UserError("Esa imagen ya está en uso.");
  }
  revalidatePath(`/books/${input.bookId}`);
}
