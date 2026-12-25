import type { Donor, DonorOption } from "@/features/donors/types";
import type {
  books,
  categories,
  bookImages,
  copies,
  locations,
  CopyOrigin,
  CopyStatus,
  CopyCondition,
  LocationHolds,
} from "@/lib/db/schema";

export type Book = typeof books.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type BookImage = typeof bookImages.$inferSelect;
export type Copy = typeof copies.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type { CopyOrigin, CopyStatus, CopyCondition, LocationHolds };

/** Selects the title fields shown in a loan or statistics row. */
export type BookSummary = Pick<Book, "id" | "code" | "title" | "author" | "imageUrl"> & {
  category: Pick<Category, "id" | "code" | "name">;
};

export interface CategoryRef {
  id: string;
  code: string;
  name: string;
  parent: { id: string; code: string; name: string } | null;
}

export interface BookListItem extends BookSummary {
  category: CategoryRef;
  copyCount: number;
  lendableCount: number;
  isHearted: boolean;
}

/** One page of the list; `total` counts every title that matches the filters. */
export interface BookPage {
  items: BookListItem[];
  total: number;
  page: number;
  pageSize: number;
}

/** Where a copy stands: a stretch of shelf. */
export type Place = Pick<Location, "id" | "cabinet" | "shelf" | "bay">;

/** A copy as its printed label shows it. */
export interface LabelledCopy {
  code: string;
  title: string;
  bookId: string;
  place: Place | null;
}

export interface CopyView extends Copy {
  location: Place | null;
  donor: Pick<Donor, "id" | "name"> | null;
  /** The open loan of this copy, if any. */
  loanId: string | null;
  /** When that loan is due back. */
  dueDate: Date | null;
  /** Set aside for a reader who has not collected it yet. */
  held: boolean;
}

export interface BookDetailed extends Book {
  category: CategoryRef;
  images: BookImage[];
  coverImage?: BookImage;
  copies: CopyView[];
  lendableCount: number;
  isHearted: boolean;
}

/** What a cover on a shelf of suggestions shows. */
export interface RelatedBook {
  id: string;
  code: string;
  title: string;
  author: string | null;
  imageUrl: string | null;
}

/** A node of the category tree. */
export interface CategoryNode extends Category {
  /** Titles in it, with those of its subcategories. */
  bookCount: number;
  children: CategoryNode[];
}

export interface LocationOption extends Location {
  categoryCode: string | null;
}

/** What the staff forms offer to choose from. */
export interface CatalogueFacets {
  categories: CategoryNode[];
  donors: DonorOption[];
  locations: LocationOption[];
}

export interface LibraryCounts {
  titleCount: number;
  copyCount: number;
  availableNow: number;
}

export interface CopyReview {
  unlabelled: number;
  unplaced: number;
}
