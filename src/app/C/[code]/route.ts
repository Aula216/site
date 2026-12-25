import { redirect } from "next/navigation";
import { getCurrentSession } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";
import { findBookOfCopy } from "@/features/books/repository/copies";

/**
 * Where the QR on a book leads: the title for a reader, the desk with that copy for a librarian.
 * The address is upper case because the QR is. See `labelLink`.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  const { user } = await getCurrentSession();
  if (can(user, "loan.handle")) redirect(`/hoy?code=${encodeURIComponent(code)}`);

  const bookId = await findBookOfCopy(code);
  redirect(bookId ? `/books/${bookId}` : `/?q=${encodeURIComponent(code)}`);
}
