"use server";

import { z } from "zod";
import { can } from "@/features/auth/permissions";
import {
  authenticatedAction,
  getSession,
  publishingAction,
} from "@/features/auth/protected-action";
import {
  AddBookImageSchema,
  AddCopySchema,
  BookIdSchema,
  CopyIdSchema,
  CreateIntakeSchema,
  CreateLocationSchema,
  ImageRefSchema,
  ImageUploadSchema,
  SearchSchema,
  SetHeartSchema,
  UpdateBookSchema,
  UpdateCopySchema,
  UpdateLocationSchema,
} from "./schemas";
import { setHeartRecord } from "./repository/titles";
import { addCopyService, deleteCopyService, updateCopyService } from "./service/copies";
import {
  addBookImageService,
  deleteBookImageService,
  setCoverImageService,
  uploadBookImageService,
} from "./service/images";
import { createLocationService, updateLocationService } from "./service/locations";
import {
  createIntakeBookService,
  deleteBookService,
  getBooksService,
  updateBookService,
} from "./service/titles";
import { Err, Ok } from "@/lib/result";
import type { ActionResult } from "@/lib/action";
import type { BookPage } from "./types";

export async function getBooks(
  filters?: z.input<typeof SearchSchema>,
): Promise<ActionResult<BookPage>> {
  const parsed = SearchSchema.safeParse(filters ?? {});
  if (!parsed.success) {
    return Err({ code: "invalid", message: "Los filtros de búsqueda no son válidos." });
  }
  const { user } = await getSession();
  const staff = can(user, "catalogue.edit");
  return Ok(await getBooksService(parsed.data, user?.emailVerified ? user.id : null, staff));
}

export const setHeart = authenticatedAction(
  SetHeartSchema,
  async ({ bookId, hearted }, session) => {
    await setHeartRecord(bookId, session.user.id, hearted);
    return { hearted };
  },
);

export const uploadBookImage = publishingAction("catalogue.edit", ImageUploadSchema, async (file) =>
  uploadBookImageService(file),
);

export const deleteBookImage = publishingAction(
  "catalogue.edit",
  ImageRefSchema,
  async ({ imageId, bookId }) => deleteBookImageService(imageId, bookId),
);

export const setCoverImage = publishingAction(
  "catalogue.edit",
  ImageRefSchema,
  async ({ imageId, bookId }) => setCoverImageService(imageId, bookId),
);

export const addBookImage = publishingAction("catalogue.edit", AddBookImageSchema, async (input) =>
  addBookImageService(input),
);

export const deleteBook = publishingAction(
  "catalogue.delete",
  BookIdSchema,
  async ({ bookId }, session) => deleteBookService(bookId, session.user.id),
);

export const updateBook = publishingAction(
  "catalogue.edit",
  UpdateBookSchema,
  async ({ id, ...data }) => updateBookService(id, data),
);

export const createIntakeBook = publishingAction(
  "catalogue.edit",
  CreateIntakeSchema,
  async ({ copies, ...data }) => createIntakeBookService(data, copies),
);

export const addCopy = publishingAction(
  "catalogue.edit",
  AddCopySchema,
  async ({ bookId, ...data }) => addCopyService(bookId, data),
);

export const updateCopy = publishingAction(
  "catalogue.edit",
  UpdateCopySchema,
  async ({ copyId, ...data }) => updateCopyService(copyId, data),
);

export const deleteCopy = publishingAction("catalogue.edit", CopyIdSchema, async ({ copyId }) =>
  deleteCopyService(copyId),
);

export const createLocation = publishingAction(
  "catalogue.edit",
  CreateLocationSchema,
  async (data) => createLocationService(data),
);

export const updateLocation = publishingAction(
  "catalogue.edit",
  UpdateLocationSchema,
  async ({ id, ...data }) => updateLocationService(id, data),
);
