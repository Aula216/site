import { Spine, SpineGap, type SpineBook } from "@/components/catalogue/spine";

/** On the first screen of a phone. */
const GAP_AFTER = 4;

/** Donated books from edge to edge, with a place left for the next one. It is a picture. */
export function GiftShelf({ books }: { books: SpineBook[] }) {
  return (
    <div
      role="img"
      aria-label="Un estante con libros donados y un espacio para el tuyo"
      className="flex h-shelf items-end gap-px overflow-hidden border-b-2 border-foreground pl-4 sm:h-shelf-tall sm:pl-6"
    >
      {books.slice(0, GAP_AFTER).map((book) => (
        <Spine key={book.code} book={book} />
      ))}
      <SpineGap>El tuyo</SpineGap>
      {books.slice(GAP_AFTER).map((book) => (
        <Spine key={book.code} book={book} />
      ))}
    </div>
  );
}
