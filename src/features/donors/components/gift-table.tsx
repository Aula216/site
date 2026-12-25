import type { CSSProperties } from "react";
import { BookCover } from "@/components/catalogue/book-cover";
import { IntentLink } from "@/components/ui/intent-link";
import type { DonorGifts } from "../repository";
import styles from "./gift-table.module.css";

type GivenBook = DonorGifts["donors"][number]["books"][number];

/** Enough to pass the edge of any screen, since a book grows with it. */
const BACK = 14;
const FRONT = 12;
export const TABLE_BOOKS = BACK + FRONT;

/** On the first screen of a phone. */
const GAP_AFTER = 1;

/** A number from 0 to 1 that is always the same for a book, so it lies the same way every time. */
function chance(code: string, salt: number) {
  let hash = salt;
  for (const letter of code) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
  return ((hash ^ (hash >>> 15)) >>> 0) / 2 ** 32;
}

/** How thick a book is, and how it was left on the table: turned a little, and not quite in line. */
function lie({ code, imageUrl }: GivenBook) {
  return {
    "--tilt": `${((chance(code, 7) - 0.5) * 11).toFixed(1)}deg`,
    "--drop": chance(code, 31).toFixed(2),
    "--pages": chance(code, 53).toFixed(2),
    ...(imageUrl && { "--cover": `url("${imageUrl}")` }),
  } as CSSProperties;
}

/** A closed book is a box: its cover on top and the three sides that a visitor can see. */
function LyingBook({ book }: { book: GivenBook }) {
  return (
    <li className={styles.place} style={lie(book)}>
      <IntentLink href={`/books/${book.id}`} aria-label={book.title} className={styles.book}>
        <BookCover title={book.title} author={book.author} imageUrl={book.imageUrl} decorative />
        <span aria-hidden className={styles.spine} />
        <span aria-hidden className={styles.foot} />
        <span aria-hidden className={styles.edge} />
      </IntentLink>
    </li>
  );
}

/** Donated books on one table, all seen from the same chair, with a place for the next one. */
export function GiftTable({ books }: { books: GivenBook[] }) {
  const front = books.slice(0, FRONT);
  const back = books.slice(FRONT);

  return (
    <div className={styles.view}>
      <div className={styles.table}>
        {back.length > 0 && (
          <ul aria-label="Libros donados" className={styles.row}>
            {back.map((book) => (
              <LyingBook key={book.id} book={book} />
            ))}
          </ul>
        )}
        <ul aria-label="Más libros donados" className={styles.row}>
          {front.slice(0, GAP_AFTER).map((book) => (
            <LyingBook key={book.id} book={book} />
          ))}
          <li className={styles.gap}>
            <a href="#donar" className={styles.yours}>
              El tuyo
            </a>
          </li>
          {front.slice(GAP_AFTER).map((book) => (
            <LyingBook key={book.id} book={book} />
          ))}
        </ul>
      </div>
    </div>
  );
}
