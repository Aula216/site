const BOOK_PATH = /^\/books\/[\w-]+$/;

/**
 * Where a sign-in leads: back to the book that asked for it, or home. The value comes from the
 * URL, so anything but a book page is ignored and a crafted link cannot send a reader elsewhere.
 */
export const returnPath = (next: unknown) =>
  typeof next === "string" && BOOK_PATH.test(next) ? next : "/";
