import { z } from "zod";

/** The codes are short, and a longer text is no code. */
const code = z.string().trim().min(1).max(20);

export const SearchBooksInput = z.strictObject({
  query: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .describe("Words of the title or the author, or a book code such as CAFG.1.05."),
});

export const BrowseSubjectInput = z.strictObject({
  subject: code.describe("A code from list_subjects. A parent code includes its subtopics."),
  available_only: z.boolean().default(false).describe("Leave out books with no free copy."),
  page: z.number().int().min(1).max(100).default(1),
});

export const GetBookInput = z.strictObject({
  code: code.describe("The code of a book, as the other tools return it."),
});

/*
 * What an answer may hold. The SDK sends the value it is given and only checks it against these, so
 * they are strict: a field that is not here fails the call instead of reaching a stranger.
 */

const bookLine = z.strictObject({
  code: z.string(),
  title: z.string(),
  author: z.string().nullable(),
  subject: z.string(),
  copies: z.number().int(),
  available: z.number().int().describe("Copies that can be borrowed now."),
  url: z.string(),
});

export const SearchBooksOutput = z.strictObject({
  total: z.number().int(),
  exact: z.boolean().describe("False when no book has every word, so these are the closest ones."),
  books: z.array(bookLine),
});

export const ListSubjectsOutput = z.strictObject({
  subjects: z.array(
    z.strictObject({
      code: z.string(),
      name: z.string(),
      books: z.number().int(),
      subtopics: z.array(
        z.strictObject({ code: z.string(), name: z.string(), books: z.number().int() }),
      ),
    }),
  ),
});

export const BrowseSubjectOutput = z.strictObject({
  subject: z.string(),
  total: z.number().int(),
  page: z.number().int(),
  pages: z.number().int(),
  books: z.array(bookLine),
});

export const GetBookOutput = bookLine.extend({
  copies: z.array(
    z.strictObject({
      state: z.enum(["available", "on_loan", "set_aside", "in_repair", "missing"]),
      place: z.string().nullable().describe("The shelf it belongs on."),
      due_back: z.string().nullable().describe("Date, for a copy on loan."),
    }),
  ),
});

export const VisitInfoOutput = z.strictObject({
  place: z.string(),
  open_now: z.boolean(),
  status: z.string(),
  days: z
    .array(
      z.strictObject({
        date: z.string(),
        hours: z.array(z.strictObject({ from: z.string(), to: z.string() })),
        closed_for: z.string().nullable(),
      }),
    )
    .describe("The coming days of classes, in the time of Lima. Empty between terms."),
  loan: z.strictObject({
    days: z.number().int().describe("0 means back on the same day."),
    renewable_once: z.boolean(),
    days_set_aside: z.number().int().describe("Opening days that a requested book waits."),
  }),
  how_to_borrow: z.string(),
});
