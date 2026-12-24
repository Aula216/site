import { z } from "zod";
import { optionalText } from "@/lib/optional-fields";

export const BorrowRequestSchema = z.object({
  bookId: z.uuid(),
  note: optionalText(500),
});

export const SetAsideSchema = z.object({ requestId: z.uuid(), copyId: z.uuid() });

export const RefusalReasonSchema = z
  .string()
  .trim()
  .min(1, "El motivo no puede estar vacío")
  .max(300, "El motivo no puede pasar de 300 caracteres");

export const RefuseRequestSchema = z.object({
  requestId: z.uuid(),
  reason: RefusalReasonSchema,
});

/** The code on the spine, as a scanner or a person types it. Stored codes are upper case. */
const CopyCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(1, "Escribe el código del ejemplar.")
  .max(40, "Ese código es demasiado largo.");

export const LendCopySchema = z.object({
  code: CopyCodeSchema,
  email: z.string().trim().toLowerCase().pipe(z.email("Escribe un correo válido.").max(255)),
  /** Only for someone without an account. */
  newName: optionalText(100),
});

export const DeskSearchSchema = z.object({ query: z.string().trim().min(2).max(100) });

export const LoanIdSchema = z.object({ loanId: z.uuid() });

/** The checks of the `loan_rules` table hold the same limits. */
export const MAX_LOAN_DAYS = 60;
export const MAX_HOLD_DAYS = 14;

export const LoanRulesSchema = z.object({
  loanDays: z.number().int().min(0).max(MAX_LOAN_DAYS),
  holdDays: z.number().int().min(1).max(MAX_HOLD_DAYS),
  renewable: z.boolean(),
});
export type LoanRules = z.output<typeof LoanRulesSchema>;

export const LOANS_PAGE_SIZE = 25;

/** The URL search parameters of the loan list. A malformed value falls back to its default. */
export const LoanListQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});
