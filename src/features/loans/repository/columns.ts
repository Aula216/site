import { bookSummaryColumns } from "@/features/books/repository/titles";
import { categories } from "@/lib/db/schema";

/** A book as the staff lists draw it: its cover, title and code. The query joins its category. */
export const deskBookColumns = { ...bookSummaryColumns, categoryCode: categories.code };
