# Catalogue

The catalogue records which titles the library holds, which copies exist of
each, where each copy stands, who gave it and whether it is on loan.

```
categories (parent_id) ──< books ──< copies >── locations
                             │          │
                             │          └── donors
                             ├──< requests >── copies
                             └──< loans >── copies
```

The columns are in [`schema/library.ts`](../src/lib/db/schema/library.ts) and
[`schema/loans.ts`](../src/lib/db/schema/loans.ts).

## Books and copies

A **book** is a title. A **copy** is one shelf unit: one code, one place, one
state. A title with an original and two photocopies is one `books` row and three
`copies` rows. Loans belong to a copy and hearts to a title.

- The imprint (edition, year, country, publisher) is on the copy, because two
  copies of one title often differ. The title carries only what is true of every
  copy.
- A set under one code is one copy with `pieces = 2`, and a loan covers all its
  pieces. `pieces` is not a stock count.
- `status` is the decision of the library: `present`, `maintenance` (not
  lendable for now) or `missing`. `condition` is what the object looks like.
  Availability is not stored: it is [derived from the loans](#loans).
- A donor row is a credit line and holds no contact data.
- A book that was never lent can be deleted, with its copies. One with loans is
  archived (`books.archived_at`): it leaves every list and page, and the record
  of who had it stays. A book that is out or has an open request cannot be
  removed. A copy that a loan or a request has named cannot be deleted; mark it
  `missing`.

## Repeated books

_Unir con un libro repetido_, in the editor of a book, joins another entry to
the open one, and cannot be undone. The open book keeps its title, category and
cover. It receives the copies of the other with their loans, requests, saves,
watches and photos, and fills the fields it had empty. The other row is archived
with `books.merged_into`, and its page leads to the book that stayed. When one
reader has an open request on both, the join is refused until staff close one.

`joinBooksRecord()` in [`joins.ts`](../src/features/books/repository/joins.ts)
does it in one batch.

## Codes

A book code is `CA`, the category code and a number: `CALB01`, or `CAFG.1.05`
for item 5 of subcategory 1 of general physics. A copy code adds the number of
the copy: `CAFG.1.05.1`.

A code is printed on a spine, so it is never edited and never reused. New ones
come from the counters `categories.next_number` and `books.next_copy`, and a
failed insert leaves a gap. A title that moves to another category keeps its
code, and so does a copy whose title is [joined](#repeated-books) with another.

Categories have two levels, and a book belongs to one with no subcategories. No
screen adds a category.

## Labels

The QR on a book is a link to its copy, `/C/<code>`. It opens the title for a
reader, and Hoy with the copy found for a librarian.
[`label-code.ts`](../src/features/books/label-code.ts) writes the link in upper
case, which a QR stores in fewer and larger squares. The camera of the site
reads only the code at the end, so a label with an old address of the site still
scans here. The camera application of a phone needs that address to redirect.

**Etiquetas** (`/admin/labels`) prints them on A4 at their real size, which is a
token in `globals.css`. `?bay=` leaves one shelf and `?book=` one title. The
browser draws the codes, since the hundreds of a full print take longer than a
request may last. It also reads them, with `zxing-wasm`
([`read-qr.ts`](../src/lib/read-qr.ts)), since Safari has no reader of its own.

## Locations

A `locations` row is one bay of one cabinet, labelled for one category. The
first copy of a title goes by default to the `primary` bay of its category, or
of the parent category, and later ones to the `extra` bay. When several bays
fit, or none, the field stays empty and staff choose
([`location.ts`](../src/features/books/location.ts)).

## Loans

A reader asks for a title (`requests.book_id`), and a loan is of a copy
(`loans.copy_id`). [Borrowing](borrowing.md) has the flow.

A copy is **lendable** when it is `present`, on no open loan, and set aside for
nobody with a `held_until` still ahead (`copyIsLendable` in
[`books/sql.ts`](../src/features/books/sql.ts)). A title is **available** when
it has a lendable copy. So lending takes the copy and returning frees it in the
statement that changes the loan. Marking a copy `missing` while it is on loan
does not end the loan.

## Search and filters

The readers' list and the staff list are one query, in pages of 60. The filters
_Sin etiqueta_ and _Sin ubicación_ are ignored for anyone who is not staff.

- SQLite's `LIKE` ignores case for ASCII letters only. `books.search` holds the
  title and author in lower case with no accents, and the query goes through the
  same function ([`search.ts`](../src/features/books/search.ts)). Every word
  must match. `books.title_key` orders the list in the same way.
- A query shaped like a code (`cafg.1.05`) becomes a range over the code
  indexes, which a `LIKE` would not use.
- A text search scans `books.search`, and _Sin etiqueta_ scans `copies`. At this
  size an index would not make them cheaper.
  [`query-plans.test.ts`](../src/features/books/query-plans.test.ts) fails when
  any other filter starts to scan a table.

## Intake

Registering a book (`/admin/books/create`) first lists the titles that match,
with _Agregar ejemplar_, so a second copy does not become a second title. The
form generates the codes and the default place. After it saves, it shows the
code in large type to write on the spine.

The browser makes a photo at most 800px wide before it sends it
([`shrink-image.ts`](../src/lib/shrink-image.ts)), because a server action
refuses a body over 1 MB.
