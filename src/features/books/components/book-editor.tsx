import { Card } from "@/components/ui/card";
import type { BookDetailed, CatalogueFacets } from "../types";
import { BookFieldsForm } from "./book-fields-form";
import { CopiesEditor } from "./copies-editor";
import { DeleteBook } from "./delete-book";
import { ImageManager } from "./image-manager";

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
  return (
    <div className="grid gap-8">
      <Card className="p-4">
        <BookFieldsForm book={book} categories={facets.categories} />
      </Card>
      <CopiesEditor book={book} locations={facets.locations} donors={facets.donors} />
      <ImageManager bookId={book.id} images={book.images} />
      {canDelete && <DeleteBook book={book} />}
    </div>
  );
}
