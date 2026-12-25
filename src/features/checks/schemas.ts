import { z } from "zod";

/** How many codes one request marks. The phone sends the rest in the next one. */
export const CODES_PER_REQUEST = 50;

/** More than the fullest shelf holds. */
const COPIES_PER_BAY = 500;

const CheckId = z.uuid();
const CopyId = z.uuid();

export const FinishCheckSchema = z.object({ checkId: CheckId });

export const MarkSeenSchema = z.object({
  checkId: CheckId,
  codes: z.array(z.string().min(1).max(40)).min(1).max(CODES_PER_REQUEST),
});

export const UnmarkSeenSchema = z.object({ checkId: CheckId, copyId: CopyId });

export const MarkMissingSchema = z.object({
  checkId: CheckId,
  copyIds: z.array(CopyId).min(1).max(COPIES_PER_BAY),
});

export const PlaceCopySchema = z.object({ copyId: CopyId, locationId: z.uuid() });
