import { updateCopyRecord } from "@/features/books/repository/copies";
import { revalidateLoanViews } from "@/features/loans/service";
import { UserError } from "@/lib/action";
import { purgePublicPages } from "@/lib/public-pages";
import {
  finishCheckRecord,
  getOpenCheckId,
  listReadCopies,
  markMissingRecords,
  markSeenRecords,
  startCheckRecord,
  unmarkSeenRecord,
} from "./repository";
import type { Reading } from "./types";

const CLOSED = "Esta revisión ya terminó.";

async function requireOpen(checkId: string) {
  if ((await getOpenCheckId()) !== checkId) throw new UserError(CLOSED);
}

export const startCheckService = (actorId: string) => startCheckRecord(actorId);

export async function finishCheckService(checkId: string, actorId: string) {
  if (!(await finishCheckRecord(checkId, actorId))) throw new UserError(CLOSED);
}

/**
 * Marks what was read on a shelf and tells what the library knew about each code. Visitors see a
 * change only when a missing copy turned up, so only then are the public pages dropped.
 */
export async function markSeenService(
  checkId: string,
  codes: string[],
  actorId: string,
): Promise<Reading[]> {
  await requireOpen(checkId);
  const found = await listReadCopies(codes);
  await markSeenRecords(checkId, codes, actorId);

  if (found.some(({ status }) => status === "missing")) {
    revalidateLoanViews();
    await purgePublicPages();
  }

  const copyOf = new Map(found.map((copy) => [copy.code, copy]));
  return codes.map((code) => ({ code, copy: copyOf.get(code) ?? null }));
}

export async function unmarkSeenService(checkId: string, copyId: string) {
  await requireOpen(checkId);
  await unmarkSeenRecord(checkId, copyId);
}

export async function markMissingService(checkId: string, copyIds: string[], actorId: string) {
  await requireOpen(checkId);
  const marked = await markMissingRecords(checkId, copyIds, actorId);
  revalidateLoanViews();
  return { marked };
}

export async function placeCopyService(copyId: string, locationId: string, actorId: string) {
  if (!(await updateCopyRecord(copyId, { locationId }, actorId))) {
    throw new UserError("Ese ejemplar ya no existe.");
  }
  revalidateLoanViews();
}
