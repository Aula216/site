import { z } from "zod";
import { ContactChannel } from "@/lib/db/schema";
import { DaySchema } from "@/features/calendar/schemas";

const LoanId = z.uuid();

export const FollowLoanSchema = z.object({ loanId: LoanId });

export const NoteContactSchema = z.object({
  loanId: LoanId,
  channel: z.enum(ContactChannel),
  note: z.string().trim().min(1).max(500),
  nextDay: DaySchema.nullable(),
});

export const ExtendLoanSchema = z.object({ loanId: LoanId, until: DaySchema });

export const CloseLoanSchema = z.object({
  loanId: LoanId,
  outcome: z.enum(["lost", "written_off"]),
});

export const MarkFoundSchema = z.object({ copyId: z.uuid() });
