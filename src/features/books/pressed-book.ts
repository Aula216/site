export interface PressedBook {
  id: string;
  code: string;
  title: string;
  author: string | null;
  imageUrl: string | null;
  categoryCode: string;
}

let pressed: PressedBook | undefined;

/** Keeps the book a reader pressed on a shelf, so its page can show it before the server answers. */
export function rememberPressed(book: PressedBook) {
  pressed = book;
}

export function pressedBook(id: string) {
  return pressed?.id === id ? pressed : undefined;
}
