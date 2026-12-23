import type { Metadata } from "next";
import { requireStaffPage } from "@/features/auth/protected-action";
import { BookEditorLoader } from "@/features/books/components/book-editor-loader";

export const metadata: Metadata = { title: "Registrar libro" };

export default async function NewBookPage() {
  await requireStaffPage();
  return <BookEditorLoader />;
}
