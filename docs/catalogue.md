# Catalogue

The catalogue records which titles the library holds, which physical copies
exist of each, where each copy stands, who gave it and whether it is on loan.
The librarians' register, a workbook with one sheet per category, is the source
of the first load. After that the app is the register.

```
categories (parent_id) ──< books ──< copies >── locations
                             │          │
                             │          └── donors
                             ├──< requests >── copies
                             └──< loans >── copies
```

The tables are defined in
[`src/lib/db/schema/library.ts`](../src/lib/db/schema/library.ts) and
[`loans.ts`](../src/lib/db/schema/loans.ts).

## Books and copies

A **book** is a title. A **copy** is one shelf unit: one code, one place, one
state. A title with an original and two photocopies is one `books` row and three
`copies` rows. Loans belong to a copy and hearts to a title: "who borrowed
this?" is about a copy, "who likes this?" is about a title.

`books`: `code` (unique, such as `CAFG.1.05`), `category_id`, `title`, `author`,
`isbn`, `description`, `image_url`, `search` (normalised title and author),
`title_key` (the normalised title the list is ordered by, see
[Search and filters](#search-and-filters)) and `next_copy`.

`copies`:

| Column                                    | Meaning                                                    |
| ----------------------------------------- | ---------------------------------------------------------- |
| `book_id`, `number`                       | The title and the copy number; unique together             |
| `code`                                    | A book code + `.` + a number; unique; printed on the spine |
| `origin`                                  | `original` or `copy` (photocopy)                           |
| `volume`                                  | Free text such as `1`, `1-2`; null when the title has none |
| `pieces`                                  | Physical pieces under the code; at least 1                 |
| `edition`, `year`, `country`, `publisher` | The imprint of this copy                                   |
| `location_id`, `donor_id`                 | Where it stands and who gave it; both nullable             |
| `status`                                  | `present`, `maintenance` or `missing`                      |
| `condition`                               | `good`, `fair` or `poor`; null when unknown                |
| `labelled`                                | Whether the code is physically on the spine                |
| `notes`                                   | Free text, kept verbatim from the register                 |

- The imprint is on the copy. The register writes edition, year, country and
  publisher next to each code, and two copies of one title often differ. The
  title carries only what is true of every copy.
- A volume set is one copy. A two-volume set under one code is one copy with
  `pieces = 2`, and a loan covers all its pieces. A title that the register
  lists as separate codes per volume stays separate titles.
- Editions are not a table. A new edition of a textbook is a different object on
  the shelf with its own code, so it is a different book. Two copies of one
  edition share a book.
- `pieces` is not a stock count. The laboratory sheet lists uncoded handouts
  with up to 16 pieces. They are one copy with `pieces = 16`, which the loan and
  availability rules treat as one unit.
- Binding words (`anillado`, `horizontal`, `empastado`) stay in `notes`; nothing
  filters on them.
- Cover images stay in `book_images` and `books.image_url`, per title.
- Deleting a book that was never lent deletes its copies, requests, hearts and
  images. A book with loans is archived instead (`books.archived_at`): it leaves
  every list and page, and the record of who had it stays. A book that is out or
  has an open request is not removed. A copy that a loan or a request has named
  cannot be deleted; mark it `missing` instead.

## Repeated books

The register gave some books two codes, in two categories. _Unir con un libro
repetido_, in the editor of a book, finds the other entry and joins it to the
open one. A librarian can do it, and it cannot be undone.

The open book stays, with its title, category and cover. It receives the copies
of the other with their loans, requests, saves, watches and photos, and takes
its author, ISBN, description and cover where it had none. The other row is
archived with `books.merged_into`, and its page leads to the book that stayed.
When one reader has an open request on both, the join is refused until staff
close one of them.

`joinBooksRecord()` in [`joins.ts`](../src/features/books/repository/joins.ts)
does it in one batch.

## Codes

A book code is `CA`, the category code and a number. Categories with
subcategories write the subcategory in: `CAFG.1.05` is general physics,
subcategory 1, item 5. The others do not: `CALB01`. A copy code adds the copy
number: `CAFG.1.05.1`, `CALB01.1`.

A code is never edited and never reused after a delete. New codes come from two
counters, each advanced by one `UPDATE ... RETURNING` statement:

- `categories.next_number` for the next book number in a leaf category;
- `books.next_copy` for the next copy number of a title.

A copy keeps its code when its title is [joined](#repeated-books) with another,
so a book can hold copies of two codes. `copies.number` then only orders them.

A failed insert leaves a gap. A moved title keeps its code, so the code stays
the label on the spine and the category stays the shelf logic.

## Labels

The QR on a book is a link to its copy, `/C/<code>`. It opens the title for a
reader, and Hoy with the copy found for a librarian. An unknown code searches
the catalogue.

`labelLink()` in [`label-code.ts`](../src/features/books/label-code.ts) writes
the link in upper case, which a QR stores in fewer and larger squares, so the
path is upper case too. The camera of the site reads only the code at the end. A
label printed for an old address of the site therefore still scans here, but the
camera application of a phone needs that address to redirect.

**Etiquetas** (`/admin/labels`) prints them on A4 paper at their real size, 23
by 32 mm with a QR of 20 mm, shelf by shelf. `?bay=` leaves one shelf and
`?book=` one title, which the editor of a book links to. A missing copy has no
label. The browser draws the codes, since the hundreds of a full print take
longer than a request to the server may last. The printed sizes are tokens in
`globals.css`.

`src/lib/read-qr.ts` reads the picture in the browser with `zxing-wasm`, since
Safari has no reader of its own. The site serves that file, about 1 MB, and the
browser fetches it when a camera opens.

## Categories

`categories` has `parent_id` (null for top level), `code` (`FG`, or `FG.1` for a
subcategory), `name` and `next_number`. A book belongs to exactly one category,
and the app refuses to put a book in a category that has subcategories. The
depth is two: the catalogue load writes two levels and no screen adds a
category.

The register numbers subcategories but does not name them. The converter
proposes names from the titles under each number; they are the `proposal` rows
of [`catalogue.review.csv`](../src/seed/catalogue.review.csv), and the
librarians confirm or rename them.

## Locations

`locations` has `cabinet`, `shelf`, `bay`, `category_id` and `holds` (`primary`
or `extra`). `cabinet, shelf, bay` is unique. A row is one bay of one cabinet,
labelled for one category: the `Clasificación` sheet, one row per cell. A shelf
is a level inside a cabinet, not a floor. The cabinets are _Mueble Principal_,
_Estante_, _Mueble marron_ and _Cajonera negra_. Cabinets are text, not a table:
they have no attribute besides a name.

A copy's place is `copies.location_id`. The form fills a default from the grid:
the first copy of a title goes to the `primary` bay of its category (or of its
parent category), and later copies go to the `extra` bay when there is one. When
several bays fit, or none, the field stays empty and staff choose
([`location.ts`](../src/features/books/location.ts)).

## Donors

`donors` keeps `name` (unique) and the optional `motivation` line. It holds no
contact data: a donor row is a credit line. `copies.donor_id` links a copy to
its donor. A donor's gifts are the copies that point at them. The
[donors page](design.md#donors-page) shows them, and the page of a book names
who gave it.

## Condition and status

Three things are separate:

- `status` is the library's decision: `present`, `maintenance` (not lendable for
  now) or `missing`. The register's `PERDIDOS` blocks load as `missing`.
- `condition` is what the object looks like: `good`, `fair`, `poor` or unknown.
  The converter sets it from a fixed list of Spanish words in `comentarios` and
  lists every hit in the review file. Staff change it by hand afterwards.
- Availability is not stored. It is derived from the loans below.

`sin forrar` (no protective cover) is a to-do, not a condition. It stays in
`notes`.

## Loans

A reader asks for a title (`requests.book_id`); a loan is of a copy
(`loans.copy_id`). See [borrowing](borrowing.md) for the flow.

- The librarian who prepares a request picks the copy on
  [Hoy](borrowing.md#hoy), defaulting to the lowest-numbered lendable one.
- Checks hold each row to its state. A `set_aside` request has a copy and a last
  day, a `refused` one a reason that is not blank, and an ended loan its
  `outcome`, the day and the person who ended it.
- A composite foreign key `(book_id, copy_id)` to `copies (book_id, id)` stops a
  request or a loan from naming a copy of another title.
- Unique indexes allow one open loan per copy and one open request per user and
  title; see [database](database.md#tables).

A copy is **lendable** when `status = 'present'`, no open loan has it and it is
set aside for nobody. A title is **available** when it has at least one lendable
copy, and a request is refused when the title has none. Marking a copy
`maintenance` or `missing` while it is on loan does not end the loan; the return
still works.

The register's loan remarks (`prestamo hasta diciembre 2023`, `devuelto`) name
no borrower. They load as notes, not as loans.

## Search and filters

The list searches by title, author and copy code, and filters by category (a
top-level category includes its subcategories) and availability. The
[staff list](#staff-lists) uses the same query, with _Sin etiqueta_
(`labelled = false`) and _Sin ubicación_ (a copy with no location). The list is
ordered by title and comes in pages of 60 (`page=` in the URL; a page past the
end shows the last one). One query reads the page and a second counts the
matches; availability, the copy count and the reader's favorite mark are
computed inside the page query, never per row from the client.

- Titles are ordered by `books.title_key`, the normalised title without the
  quotes or `¿` it opens with, then by code. The order is word by word on that
  text, so `ñ` sorts with `n` and not after `z`. The index
  `books_title_key_idx (title_key, code)` serves the order, so a page never
  sorts the table.
- SQLite's `LIKE` is case-insensitive for ASCII only, so `ángel` would not find
  `Ángel`. `books.search` stores the title and author lowercased with accents
  removed, and the query goes through the same function
  ([`search.ts`](../src/features/books/search.ts)) before the `LIKE`. Each word
  of the query must match.
- A query shaped like a code (`cafg.1.05`) matches `books.code` and
  `copies.code` by prefix, so a typed spine label finds its title. Codes are
  stored in upper case (the `categories_code_check` constraint holds the
  category part), and the prefix becomes a range
  (`code >= 'CAFG.1.05' AND code < 'CAFG.1.06'`), which the unique code indexes
  serve; a `LIKE` would not use them.
- Filters are URL search parameters, so a filtered list can be shared.
- The unlabelled and unplaced filters are for staff. For any other caller the
  service ignores them
  ([`getBooksService`](../src/features/books/service/titles.ts)).
- The availability and unplaced filters are semi-joins on `copies`
  (`book_id IN (SELECT book_id FROM copies WHERE …)`) that use
  `copies_location_idx` and `copies_book_number_unique`. A lendable copy is
  found through the partial indexes `loans_open_copy_idx` and
  `requests_held_copy_idx`.
- Two scans remain. A text search scans `books.search`, because `LIKE '%word%'`
  has a leading wildcard that no B-tree serves; at a few hundred titles that is
  a read of one narrow column. The staff-only _Sin etiqueta_ filter scans
  `copies` for `labelled = 0`, a small share of the rows, which an index would
  not make cheaper. The tests in
  [`query-plans.test.ts`](../src/features/books/query-plans.test.ts) fail if any
  other filter starts scanning `copies`, `loans`, `requests`, `user_book_hearts`
  or `categories`.

## Entered by hand, derived

| Entered by staff                                 | Derived                                     |
| ------------------------------------------------ | ------------------------------------------- |
| Title, author, category                          | Book code and number                        |
| Per copy: origin, volume, pieces, imprint, notes | Copy number and code                        |
| Donor (picked, or created in place)              | Default location from category and origin   |
| Status and condition changes                     | `search` text                               |
| `labelled`, when the label is stuck              | Availability, from copy status and loans    |
| Location, when the default is empty or wrong     | `labelled = false` for codes the app issued |

## Data load

The librarians' register reaches the database through a normalised file
committed to the repository, not through the workbook, so no host needs the
workbook or Python, and every decision the conversion made is in a file the
librarians can review. How the file is made and loaded, locally and in
production, is in [database](database.md#seeds). Donor names are credit lines;
the file holds no contact data.

## Pages

### List

`/` is one search field and the shelf under it
([`catalogue-search.tsx`](../src/features/books/components/catalogue-search.tsx),
[`book-list.tsx`](../src/features/books/components/book-list.tsx)). The field is
the largest control on the page.

- One cover per title on a shelf, with the title and author under it. Only a
  title that cannot be borrowed is marked: _No disponible_ or _Sin ejemplares_.
  The cover and its text link to the title.
- Typing searches after a short pause. Two more controls narrow the shelf: the
  category and _Todos_ or _Disponibles_. From 1024px the categories are a list
  beside the shelf, each with its number of titles, and the open one shows its
  subcategories. On a narrower screen they are a select, and on a phone the two
  share a row. Everything is in the URL.
- A count of the matches sits above the list, with _Quitar filtros_ when any
  filter is on. Below it, when there is more than one page, the range
  (`61–120 de 180`) sits between _Anteriores_ and _Siguientes_.
- When nothing matches, the empty state suggests fewer words and offers _Quitar
  filtros_. An empty catalogue says so.
- The list stays on screen, dimmed, while a new search loads.
- `/` focuses the search from anywhere on the page outside a field.

### Detail

`/books/<id>` ([`page.tsx`](<../src/app/(site)/books/[id]/page.tsx>)) answers
one question first: is it available.

- Cover, title and author, with the category and its parent as links to the
  filtered list. The back link returns to the last search, filters and page of
  the catalogue in this browser tab, however the reader reached the book. The
  catalogue stores that query in `sessionStorage` as `216:catalogue`. On a phone
  the title sits beside a small cover, so the availability is on the first
  screen, and only the closest category is shown.
- One card says how to take the book home. It opens with the state and, under
  it, the place of a copy on the shelf. When all copies are out it gives the
  earliest due date that is still ahead, and no date when every one has passed
  ([`standing.ts`](<../src/app/(site)/books/[id]/components/standing.ts>)). A
  reader who asked for the title, or has it, reads their own state instead, also
  when no copy is lendable.
- The one action of the card is _Pedir prestado_, with a note behind _Agregar
  una nota_. A visitor is asked to sign in and
  [comes back to the book](auth.md), and an unverified account to verify its
  email. The card ends with the sign of the room. Outside a term it also says
  that the answer comes when the room opens again.
- Anyone with a verified account can save the title, and staff can open its
  editor. Both buttons are at the end of the line of the back link.
- The description and the facts follow: edition, year, publisher, code and who
  donated it. A title with several copies lists them under the facts, with the
  edition, the place and the state of each. Staff change the state of a copy
  there, unless a reader has it or is coming for it.

### Intake and edit

`/admin/books/create` and `/admin/books/<id>` are staff-only. Intake uses
[`book-intake-form.tsx`](../src/features/books/components/book-intake-form.tsx);
the existing-title editor uses
[`book-editor.tsx`](../src/features/books/components/book-editor.tsx).

- Intake starts with the title, which has focus except on a touch screen.
  Matching titles are listed with _Agregar ejemplar_, which adds a default copy
  to that title, so a second copy does not become a duplicate title.
- Intake asks for the title, author, ISBN, category and number of copies. The
  category chosen last is remembered in the browser. Codes and default copy
  data, including the category's default location when one is unambiguous, are
  generated when the form is saved. Later copies use the category's extra bay
  when one is configured.
- Saving shows the issued copy code in large type, for the librarian to write on
  the spine, with _Registrar otro_ as the focused primary action and a link to
  the editor for the place and photos.
- Edit changes the title fields, adds, edits and deletes copies, manages the
  cover and other images, and deletes or archives the book after a confirmation.
  The codes and copy numbers are read-only.
- The browser makes a photo at most 800px wide before it sends it
  ([`shrink-image.ts`](../src/lib/shrink-image.ts)). A photo from a phone is
  several megabytes, and a server action refuses a body over 1 MB.

### Staff lists

- **Libros** (`/admin/books`) finds a title by its name, author or code and
  opens its editor. _Sin etiqueta_ and _Sin ubicación_ keep the titles with a
  copy that still needs a label or a place.
- **Ubicaciones** (`/admin/locations`) lists the places (cabinet, shelf, bay,
  category), where one is added or edited.
- **Donantes** (`/admin/donors`) lists the donors, where one and their
  motivation line are added or edited.
