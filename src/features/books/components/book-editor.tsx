import { CardList } from "@/components/ui/card";
import type { BookDetailed, CatalogueFacets } from "../types";
import { BookFieldsForm } from "./book-fields-form";
import { CopiesEditor } from "./copies-editor";
import { DeleteBook } from "./delete-book";
import { ImageManager } from "./image-manager";
import { JoinBook } from "./join-book";

/** Each part saves on its own, so a refused change never holds back another. */
export function BookEditor({
  facets,
  book,
  canDelete,
}: {
  facets: CatalogueFacets;
  book: BookDetailed;
  canDelete: boolean;
}) {
  // Joining a book fills the empty fields of this one, so the form starts again from the new values.
  const joinedCopies = book.copies.filter(({ code }) => !code.startsWith(`${book.code}.`)).length;

  return (
    <div className="grid gap-10">
      <BookFieldsForm key={joinedCopies} book={book} categories={facets.categories} />
      <CopiesEditor book={book} locations={facets.locations} donors={facets.donors} />
      <ImageManager bookId={book.id} images={book.images} />
      <CardList>
        <JoinBook book={book} />
        {canDelete && <DeleteBook book={book} />}
      </CardList>
    </div>
  );
}
