# Database

216 stores everything in Cloudflare D1, which is SQLite, through Drizzle. The
schema is defined in `src/lib/db/schema/`. The SQL that creates it is in
[`migrations/`](../migrations), and `wrangler` applies those files.

## Migrations

| Command                         | Does                                                               |
| ------------------------------- | ------------------------------------------------------------------ |
| `bun run db:migrate`            | Apply pending migrations to the local database.                    |
| `bun run db:migrate:production` | Apply pending migrations to the production database.               |
| `bun run db:generate`           | Write a new migration from the difference to the schema files.     |
| `bun run db:seed`               | Add the demo accounts, catalogue and covers to the local database. |
| `bun run db:reset`              | Delete the local data, then migrate and seed.                      |
| `bun run db:seed:sql`           | Write the catalogue and covers as `catalogue.sql`.                 |
| `bun run db:seed:production`    | Write `catalogue.sql` and apply it to production.                  |
| `bun run account`               | Create an account or set its role. `--remote` targets production.  |

`bun run dev` runs `db:migrate` first. The local database lives in
`.wrangler/state`. `bun run deploy` runs `db:migrate:production` before it
uploads the Worker.

Wrangler records applied migrations in the `d1_migrations` table and applies
each file once, in order. A migration that fails is rolled back.

### Changing the schema

1. Edit a file in `src/lib/db/schema/`. Export new tables from
   `schema/index.ts`.
2. Run `bun run db:generate`. Read the new file in `migrations/`: SQLite cannot
   alter every column in place, so drizzle-kit may recreate a table, and a
   recreated table loses rows unless you copy them.
3. Run `bun run db:migrate` and check the app locally.
4. Commit the schema change with the migration. Never edit a migration that has
   been applied in production; add a new one.

Migrations change structure. The categories and the rest of the catalogue come
from the seed below; production gets them as
[a SQL file](deployment.md#load-the-catalogue).

## Seeds

[`run.ts`](../src/seed/run.ts) is the entry point of `bun run db:seed`. It runs
three seeds and only ever writes to the local database. Every insert does
nothing when the row exists, so the seed is safe to repeat and never overwrites
an edit.

- [`demo.ts`](../src/seed/demo.ts) inserts three accounts. Changing
  `SEED_PASSWORD` does not change the password of an account that already
  exists.
- [`catalogue.ts`](../src/seed/catalogue.ts) inserts the librarians' register:
  36 categories, 28 locations, 39 donors, 524 titles and 579 copies. Ids are
  version 5 UUIDs derived from codes and names ([`ids.ts`](../src/seed/ids.ts)),
  so every host gets the same rows. D1 allows 100 bound parameters per
  statement, so the inserts are chunked to stay under it.
- [`covers.ts`](../src/seed/covers.ts) gives each file in `public/covers/` to
  the title with that code. A title that has a cover keeps it. See
  [design](design.md#committed-covers).

The catalogue seed reads [`catalogue.json`](../src/seed/catalogue.json), a
normalised copy of the register, so no host needs the workbook or Python.
Regenerate it, and read the review file, when the librarians change the
register:

```bash
python3 -I scripts/convert-register.py "<path to the register>.xlsx"
```

[`convert-register.py`](../scripts/convert-register.py) uses the Python standard
library and writes `catalogue.json` and
[`catalogue.review.csv`](../src/seed/catalogue.review.csv). The converter:

- reads each sheet's header row, so column order does not matter, and each block
  (`COPIAS`, `PERDIDOS`, `metadata`) separately;
- skips the superseded `Matemática Básica` and `Matemática Básica 1` sheets;
- trims text and repairs the spellings it knows (`tipo`, donors, accents);
- drops blank rows, placeholder codes (`CALB00.1`), repeated rows and rows with
  no title, and gives uncoded rows a new code from the category counter;
- repairs codes whose subcategory disagrees with the subcategory column;
- applies a small table of per-row overrides for what a rule cannot fix (title
  and author swapped, a publisher in the donor column).

The review file has one row per decision: `kind`, `sheet`, `row`, `code`, `what`
and `detail`. The kinds are `skipped sheet`, `dropped`, `repaired`, `merged`,
`guess`, `condition`, `proposal` and `check`. The librarians read it to confirm
the guesses and the subcategory names.

### Seeding production

`bun run db:seed:sql` writes the catalogue and cover seeds, and no accounts, to
the git-ignored `catalogue.sql` ([`sql.ts`](../src/seed/sql.ts)). It builds the
statements with the same code as `db:seed` and writes their values into the SQL,
because `wrangler d1 execute --file` takes no bound parameters. A test applies
the file to an empty database with Wrangler and checks that it holds the same
rows as `db:seed`. The commands to apply it are in
[deployment](deployment.md#load-the-catalogue).

### Demo data

| Email                    | Role      |
| ------------------------ | --------- |
| `admin@unmsm.edu.pe`     | admin     |
| `librarian@unmsm.edu.pe` | librarian |
| `student@unmsm.edu.pe`   | user      |

All three share one password: `SEED_PASSWORD`, or `password123` when it is
unset. The accounts are created already email-verified.

## Types and defaults

- Ids are text UUIDs, generated by the app when the row is inserted.
- Timestamps are integers in milliseconds, which Drizzle reads as `Date`.
  Columns the app does not set default to the current time in SQL.
- Booleans are `0` or `1`, which Drizzle reads as `boolean`.
- Copy and loan statuses, a copy's origin and condition, and a location's
  `holds` are text with a `CHECK` constraint.
- Search runs `LIKE` on `books.search`, the title and author lowercased with
  accents removed, because `LIKE` ignores case for ASCII letters only.
  `books.title_key` is the normalised title the list orders by. The app sets
  both columns on every write
  ([`derivedTitleColumns`](../src/features/books/search.ts)).
- D1 allows 100 bound parameters per statement. Code that selects rows "in a
  list of ids" uses a subquery or a join, not `IN (?, ?, …)`.
- A subquery that counts rows for the outer table must name the outer column
  with `outer()` from [`qualified.ts`](../src/lib/db/qualified.ts). Drizzle
  drops the table name in a single-table query, and an unqualified `id` inside
  the subquery refers to the subquery's own table.

## Tables

| Table                                                  | Holds                                        |
| ------------------------------------------------------ | -------------------------------------------- |
| `user`, `session`                                      | Accounts and sign-in sessions.               |
| `email_verification_request`, `password_reset_session` | One-time codes.                              |
| `categories`                                           | Categories, two levels deep.                 |
| `books`, `book_images`                                 | Titles and their images.                     |
| `copies`                                               | Physical copies of a title.                  |
| `locations`                                            | Bays of cabinets, where copies stand.        |
| `donors`                                               | Credit lines for the people who gave books.  |
| `team_profiles`                                        | What a volunteer says on the team page.      |
| `onboarding`                                           | When a librarian finished the welcome.       |
| `user_book_hearts`                                     | Favorites.                                   |
| `requests`                                             | Who asked for which title, and the answer.   |
| `loans`                                                | Which copy each person took and brought.     |
| `loan_rules`                                           | One row: how long a loan and a wait last.    |
| `weekly_slots`, `shift_changes`, `terms`, `closures`   | The [calendar](calendar.md).                 |
| `attendance`                                           | When each librarian was in the room.         |
| `group_bookings`                                       | Study groups that have the room.             |
| `follow_ups`                                           | Contacts with readers about overdue books.   |
| `stock_checks`, `stock_check_marks`                    | Checks of the shelves, and each copy's mark. |
| `reminders`                                            | Emails about due dates, sent or to send.     |
| `chat_accounts`, `chat_codes`                          | Linked WhatsApp accounts, and codes to link. |
| `book_watches`                                         | Who the bot tells when a book is back.       |
| `notices`                                              | What the [bot](bot.md) already said.         |
| `rate_limit`                                           | Counters behind rate limits.                 |
| `events`                                               | Append-only log of who changed what.         |

The columns and the reasons for the catalogue tables are in
[catalogue](catalogue.md).

Unique indexes enforce rules that concurrent requests could otherwise break: one
open request per user and book (`requests_open_idx`), one set-aside request per
copy (`requests_held_copy_idx`), one open loan per copy (`loans_open_copy_idx`),
one loan per request (`loans_request_idx`), one present stay per librarian
(`attendance_present_idx`), one image row per stored object
(`book_images_image_url_idx`) and one favorite per user and book
(`user_book_hearts_user_book_idx`). Code that writes these tables inserts and
handles the conflict instead of checking first.

Plain indexes serve the reads that run on every page:
`books_title_key_idx (title_key, code)` for the list order, `books_code_unique`,
`copies_code_unique` and `copies_book_number_unique (book_id, number)` for code
lookups and the per-title copy reads, `copies_location_idx`, `copies_donor_idx`
and `copies_status_idx` for the place, donor and collection availability reads,
`copies_book_status_idx (book_id, status)` for the lendable copies of one title,
`requests_user_idx (user_id, requested_at)` and
`loans_user_idx (user_id, lent_at)` for what a reader has, and
`book_images_book_idx` and `user_book_hearts_book_idx` for the per-title images
and favorite counts. A foreign key column without an index is a scan on every
delete of its parent, so each one that a screen or a delete reads has one:
`requests_book_idx`, `loans_book_idx` and `loans_copy_idx` are there for that.

Two partial indexes serve the loan pages:
`requests_queue_idx (requested_at, id)` where `status = 'waiting'` and
`loans_due_idx (due_at, id)` where `outcome IS NULL`.

A loan outlives what it points to. Its foreign keys to the reader, the copy and
the title are `RESTRICT`, so nothing deletes a person or a title that has loans.
The checks on both tables are in [catalogue](catalogue.md#loans).

## Reader collection counts

The about page and the donors page read title, copy and currently available
counts from `getLibraryCounts` in
[`src/features/books/repository/counts.ts`](../src/features/books/repository/counts.ts).
The query uses three scalar subqueries in one statement. Available copies are
defined in [Architecture](architecture.md#shared-state). The status index
narrows the copy read, and `loans_open_copy_idx` and `requests_held_copy_idx`
answer for each copy whether it is out or set aside. Archived titles and their
copies are not counted.

The donors page uses one grouped read that inner-joins `donors`, `copies` and
`books`, so a donor without copies is not listed. It orders donors by their
total copies and groups the returned rows in memory to show each donor's titles.
The page of one donor reads the same rows for that donor, and counts the loans
of their copies. The profile page ("Mis libros") uses three authenticated reads:
the reader's loans, their requests that did not become a loan, and the favorites
with their availability.

## Loan desk queries

[Hoy](borrowing.md#hoy) runs four statements and the
[loan desk](borrowing.md#loan-desk) two, however many rows they show. They are
in [`features/loans/repository/`](../src/features/loans/repository):

- `getLoanCounts` returns four counts in one statement: waiting requests, copies
  set aside, open loans and overdue loans. The header uses it on every page of
  staff.
- `listWaitingRequests` and `listHeldRequests` return at most 50 rows each. A
  waiting request carries the lendable copies of its title as a JSON array built
  by a correlated subquery over `copyIsLendable`, so no row triggers a further
  query.
- `listLoansDueBetween` returns the loans due today, and `listOpenLoans` one
  page of 25 on the loan desk.

A search (`?q=`) adds `countOpenLoans`, because the count of a filtered list is
not one of the four. The search is a `LIKE` over the normalised title and
author, the reader's name and email, and the copy code. It reads only the open
loans, a small set.

[Por recuperar](borrowing.md#por-recuperar) runs four statements: the overdue
loans, their contacts, their sent emails and the missing copies.

The waiting requests are read through `requests_queue_idx` and the loans through
`loans_due_idx`, which hold the rows in the order they are shown, so neither
list is sorted. Each count is answered from a partial index. The tests in
[`desk.test.ts`](../src/features/loans/desk.test.ts) assert these plans.
