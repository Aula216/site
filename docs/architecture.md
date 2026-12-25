# Architecture

216 is a Next.js App Router application. Pages render on the server, and the
browser calls server actions for every mutation. Two HTTP APIs serve programs:
`src/app/api/bot/`, for the [WhatsApp bot](bot.md), and `src/app/mcp/`, for
[AI assistants](mcp.md). Cloudflare D1 (SQLite) holds the data and Cloudflare R2
holds the images.

```text
browser
  └─ src/app/**                 routes: server pages + client components
       ├─ server page read ──── service.ts or repository.ts
       └─ client mutation ───── actions.ts: validate, authorize
                                  └─ service.ts: rules and revalidation
                                       └─ repository.ts: Drizzle queries
                                            └─ src/lib/db/index.ts: connection
```

## Layers

Each feature in `src/features/` follows the same shape. `auth` queries through
`getDb()` in `core/` and has no repository. A layer that covers more than one
subject is a folder with a file for each: `books/repository/copies.ts`.

| File            | Responsibility                                                   |
| --------------- | ---------------------------------------------------------------- |
| `actions.ts`    | Server actions. Parse input with Zod, check the role, call down. |
| `service.ts`    | Logic that is more than one query, and cache revalidation.       |
| `repository.ts` | Drizzle queries for the feature.                                 |
| `schemas.ts`    | Zod schemas for action input.                                    |
| `types.ts`      | Types shared with components.                                    |
| `components/`   | Client components that belong to the feature.                    |

Permission checks happen in actions through `protectedAction`,
`publishingAction` and `authenticatedAction`
([`protected-action.ts`](../src/features/auth/protected-action.ts)). A wrapped
handler runs only after the session, the permission and the Zod parse all pass.
See [accounts and roles](auth.md#roles) for which action uses which wrapper.

Imports run one way: `src/lib`, `auth`, `donors`, `calendar`, `books`, `loans`,
`recovery`, `checks`, `reports`, `chat`, `changes`, then `src/app`. `changes`
does not use `chat`, and `users` and `team` use only `auth` and `src/lib`. `mcp`
uses only `calendar`, `books`, `loans` and `src/lib`, so it cannot reach an
account. A page joins what two features know, as the book page does with a title
and the reader's request. `.oxlintrc.json` refuses an import that runs the other
way. Tests may cross.

## Directory map

| Path                               | Owns                                                                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `src/app/(site)/`                  | The readers' site: `/` is the catalogue. Its layout has the header and the footer.                                         |
| `src/app/(site)/books/[id]/`       | Book detail page with its own components.                                                                                  |
| `src/app/(own)/`                   | A person's own pages. The layout frames them with the panel for the staff and with the site for a reader.                  |
| `src/app/(own)/profile/`           | "Mis libros": the person's current loans, favorites and past loans.                                                        |
| `src/app/(own)/reservar/`          | "Reservar la sala": the room for a study group.                                                                            |
| `src/app/(own)/account/`           | "Mi cuenta": name, email, password, passkeys, linked WhatsApp and open sessions. See [accounts](auth.md#mi-cuenta).        |
| `src/app/(simple)/auth/`           | Sign-in, sign-up, email verification and password reset pages, sharing `auth-shell.tsx`.                                   |
| `src/app/(simple)/`                | Short pages under the slim footer: the auth pages, `about`, `horario`, and `privacy` and `terms`, which are MDX.           |
| `src/app/(site)/` (the rest)       | `donors` and `team` query D1 at render.                                                                                    |
| `src/app/(staff)/`                 | The panel: `/hoy` and one page per job under `/admin`. Each page checks its permission.                                    |
| `src/components/staff/`            | The shell of the panel: `nav.ts` lists its pages, and `StaffPage` frames each one. See [design](design.md#admin).          |
| `src/features/loans/`              | Requests and loans. `repository/` has a file for each, and `reader.ts` for what one reader has. `dates.ts` sets due dates. |
| `src/features/recovery/`           | Overdue loans: contacts, decisions, missing copies, and the reminder emails. See [borrowing](borrowing.md#por-recuperar).  |
| `src/features/checks/`             | The check of the shelves, copy by copy. See [borrowing](borrowing.md#revisión).                                            |
| `src/features/reports/`            | What happened in a period, on pages and in CSV files. See [reports](reports.md).                                           |
| `src/features/changes/`            | Reads the log of changes and puts each one in words. See [accounts and roles](auth.md#log-of-changes).                     |
| `src/features/chat/`               | Linked WhatsApp accounts, the commands of the bot and its notices. See [bot](bot.md).                                      |
| `src/app/api/bot/`                 | The two routes that the bot calls.                                                                                         |
| `src/features/mcp/`                | The read-only tools for AI assistants, served by `src/app/mcp/`. See [MCP server](mcp.md).                                 |
| `bot/`                             | The WhatsApp bot, a Go program. It runs on a server of its own and is not part of the Worker.                              |
| `src/features/calendar/`           | Shifts, terms, closures, attendance and the open sign. See [calendar](calendar.md).                                        |
| `src/features/groups/`             | Study groups that book the room. See [calendar](calendar.md#study-groups).                                                 |
| `src/features/guide/`              | The welcome, first steps and guide of the librarians. See [design](design.md#guide).                                       |
| `src/features/auth/`               | Sessions, passwords, passkeys, one-time codes, rate limits. See [accounts and roles](auth.md).                             |
| `src/features/books/`              | Titles, copies, locations, categories, images, search and filters, favorites, collection counts and the staff forms.       |
| `src/features/books/search.ts`     | Search text normalisation and code detection. `sql.ts` holds the shared SQL fragments.                                     |
| `src/features/books/location.ts`   | The default location of a new copy. `copy-draft.ts` turns the copy form into action input.                                 |
| `src/features/users/`              | Profile updates and role changes.                                                                                          |
| `src/features/donors/`             | Donors, their settings form, their shelves and their badges. See [design](design.md#donors-page).                          |
| `src/features/team/`               | The volunteers who open the room, in public. See [design](design.md#team-page).                                            |
| `src/components/catalogue/`        | Shared public catalogue presentation, including generated and stored book covers.                                          |
| `src/components/ui/`               | The design system's primitives. [Design](design.md#primitives) lists them.                                                 |
| `src/components/layout/`           | Header and footer.                                                                                                         |
| `src/lib/db/schema/`               | Drizzle table definitions. See [database](database.md).                                                                    |
| `migrations/`                      | SQL migrations for D1, generated by `drizzle-kit` and applied by `wrangler`.                                               |
| `src/seed/run.ts`                  | `bun run db:seed`: demo accounts (`demo.ts`), catalogue (`catalogue.ts`) and covers (`covers.ts`).                         |
| `src/seed/sql.ts`                  | `bun run db:seed:sql`: the catalogue and cover seeds as `catalogue.sql` for production.                                    |
| `scripts/convert-register.py`      | Writes `src/seed/catalogue.json` and `catalogue.review.csv` from the workbook. See [database](database.md#seeds).          |
| `src/testing/`                     | For tests: `createTestDatabase()`, a temporary local D1 with every migration applied, `insertBook()` and `insertLoan()`.   |
| `src/lib/lima.ts`                  | Days in the time zone of the library.                                                                                      |
| `scripts/account.ts`               | `bun run account`: creates an account or changes its role. The logic is in `auth/core/account.ts`.                         |
| `src/lib/db/index.ts`              | `getDb()`: Drizzle over the `DB` D1 binding.                                                                               |
| `src/lib/db/qualified.ts`          | `outer()`: column references for correlated subqueries.                                                                    |
| `src/lib/mail.ts`                  | Sends an email as the library through the `EMAIL` binding.                                                                 |
| `src/lib/emails/`                  | The MJML sources of the emails and `renderEmail()`. See [design](design.md#emails).                                        |
| `src/lib/storage.ts`               | R2 helpers over the `_216_storage` binding, and the `/media/` URL of an object.                                            |
| `public/covers/`                   | The committed covers, one `<code>.webp` per title. See [design](design.md#committed-covers).                               |
| `public/figures/`                  | The people of the team page. See [design](design.md#team-page).                                                            |
| `scripts/cover.ts`                 | `bun run cover`: writes a cover to `public/covers/`, or copies the photos uploaded in production.                          |
| `src/app/media/`                   | Route that serves R2 objects at `/media/<key>`.                                                                            |
| `src/app/C/[code]/`                | Where the QR on a book leads. See [catalogue](catalogue.md#labels).                                                        |
| `src/features/auth/core/mailer.ts` | Verification and reset codes, and the notice of a changed account.                                                         |
| `src/lib/result.ts`                | `Ok`/`Err` result type for fallible service calls.                                                                         |
| `src/middleware.ts`                | Session cookie refresh and the same-origin check on non-GET requests.                                                      |

`@/` resolves to `src/` (`tsconfig.json`).

## Boundaries

- Server components may import a repository for a page read. Client components
  never import repositories; they call server actions for mutations.
- Application code reaches D1 only through `getDb` in
  [`src/lib/db/index.ts`](../src/lib/db/index.ts) and R2 only through
  [`src/lib/storage.ts`](../src/lib/storage.ts), whose objects are served at
  `/media`. `src/seed/run.ts` runs outside the Worker and reads `env.DB` through
  `getPlatformProxy`. `scripts/account.ts` and `scripts/cover.ts` run outside it
  too and use `wrangler d1 execute`.
- Stored image URLs are paths, never absolute URLs: `/media/<key>` for an upload
  in R2 and `/covers/<code>.webp` for a committed file. The bucket needs no
  public address.
- Password and session code uses Web Crypto and `@oslojs`, not Node-only APIs,
  so it runs on Workers.

## Shared state

Several requests and Worker instances change the same rows at once. Every
transition below is one SQL statement or one `db.batch` (D1 runs a batch as a
transaction), with its precondition in the `WHERE` clause. A service never reads
a state, decides, and then writes. A transition whose precondition fails changes
nothing and reports that it did not happen.

**Request** (`requests.status`) and **loan** (`loans.outcome`, null while the
copy is out). Only `features/loans/repository/` and
`features/recovery/repository.ts` change them.

| Request from           | To          | Owner                 | Condition                                                                        |
| ---------------------- | ----------- | --------------------- | -------------------------------------------------------------------------------- |
| (none)                 | `waiting`   | `createRequestRecord` | The title has a lendable copy, and the reader no open request on it or late book |
| `waiting`              | `set_aside` | `setRequestAside`     | The chosen copy belongs to the title and is lendable. Sets `held_until`          |
| `waiting`, `set_aside` | `refused`   | `refuseRequestRecord` | Still open. Sets `refusal_reason`                                                |
| `waiting`, `set_aside` | `collected` | `lendCopyRecord`      | In the batch that writes the loan                                                |
| `set_aside`            | `expired`   | `expireHolds`         | `held_until` has passed                                                          |

| Loan from  | To                    | Owner               | Condition                                                                      |
| ---------- | --------------------- | ------------------- | ------------------------------------------------------------------------------ |
| (none)     | open                  | `lendCopyRecord`    | The copy is lendable to that reader, who is not suspended and has no late book |
| open       | `returned`            | `returnLoanRecord`  | Still open                                                                     |
| `returned` | open                  | `reopenLoanRecord`  | The copy is on no other loan and set aside for nobody                          |
| open       | open, later date      | `renewLoanRecord`   | The reader's own, not renewed or late, and no waiting reader needs the copy    |
| open       | open, later date      | `extendLoanRecord`  | Still open, and the new date is later                                          |
| open       | open, later date      | `extendLoanRecords` | The same, for the loans due while the library is closed                        |
| open       | `lost`, `written_off` | `closeLoanRecord`   | Still open. Marks the copy `missing` in the same batch                         |

Unique partial indexes stop the races: `requests_open_idx` allows one open
request per user and book, `requests_held_copy_idx` one set-aside request per
copy, `loans_open_copy_idx` one open loan per copy, and `loans_request_idx` one
loan per request. An insert that loses is ignored and writes no row.

**Copy** (`copies.status`). A librarian sets `present`, `maintenance` or
`missing` from the title page or the editor. Closing a loan whose book did not
come back marks it `missing`, and **Apareció** marks it `present`. A check of
the shelves does both, in the batch that writes its mark. Whether a copy is
taken is not stored. It is **lendable** when it is `present`, on no open loan,
and set aside for nobody with a `held_until` still ahead
([`books/sql.ts`](../src/features/books/sql.ts)). So lending takes the copy and
returning frees it in the statement that changes the loan, and a set-aside copy
is free the moment its date passes, before any row says `expired`.

**Check** (`stock_checks.closed_at`, null while it is open, owned by
`features/checks/repository.ts`). `startCheckRecord` inserts one only when none
is open, so two people who press **Empezar** share it. A copy has one mark per
check, `seen` or `missing`. Every mark requires an open check. Only a lendable
copy without a mark becomes `missing`, so a book that was lent or read while the
list was on screen keeps its state.

**Title** (`books.archived_at`, owned by `removeBookRecord` and
`joinBooksRecord`). Removing a title deletes it when it was never lent and
archives it otherwise, in one batch. An archived title is out of every list and
page. A title with an open loan or request stays. Joining two titles archives
one and sets its `merged_into`, which never names another archived title, see
[Repeated books](catalogue.md#repeated-books).

**Codes** (`categories.next_number`, `books.next_copy`). A new book code or copy
number is taken by one `UPDATE ... RETURNING` on the counter, so two requests
never receive the same code. A failed insert leaves a gap.

**Favorite** (`user_book_hearts`, owned by `setHeartRecord`). A user has the
book as a favorite or not, and the action says which state it wants: `setHeart`
takes `hearted`, not a toggle. Adding is an insert that does nothing when the
row exists or the book does not, and removing is a delete, so repeating a call
changes nothing and simultaneous calls end in the last state asked for. The
unique index `user_book_hearts_user_book_idx` allows one row per user and book.

**Book images.** `books.image_url` is the URL of the image with `is_cover`. The
image writes in `features/books/repository/images.ts` change both in one batch,
and `book_images_image_url_idx` keeps one image row per stored object.

**Shift** (`shift_changes`). Taking one requires that it is free, and giving it
up that it is the caller's, both checked in the statement that writes the row.

**Stay** (`attendance`). `attendance_present_idx` allows one open stay per
person, so pressing twice opens once. The room is open while a stay has no
`left_at` and its `expected_until` is ahead, so nothing has to run to close it.

**Reminder** (`reminders`, owned by `sendReminders`). Its key is the loan, the
due date and the kind, and the insert does nothing when the row exists.
`sent_at` is written after the send, so a run that dies between the two repeats
that email.

**Events** (`events`, written by `recordEvent` in `src/lib/db/events.ts`). An
append-only log of who changed what. The insert is in the batch of the change
and adds a row only when that change touched one, so a refused change leaves no
event. `detail` holds the values before and after. Admins read the log on
[a page](auth.md#log-of-changes).

**Rate limits** (`rate_limit`, owned by `features/auth/core/rate-limit.ts`). A
row is `(key, count, stamped_at, expires_at)`. Each limiter changes it with one
upsert whose `WHERE` holds the allow condition, and every attempt first deletes
rows past `expires_at`. Only the limiter that owns a key prefix writes it. See
[accounts and roles](auth.md#rate-limits) for the limits.

## Build and runtime

`next dev` runs with the Workers bindings simulated locally
(`initOpenNextCloudflareForDev` in `next.config.ts`).
`opennextjs-cloudflare build` turns the Next.js output into
`.open-next/worker.js`. The Worker entry is `src/worker.ts`, which calls it and
runs the [reminders](borrowing.md#reminders) on the cron in `wrangler.jsonc`.
See [deployment](deployment.md).

## The public page cache

`src/worker.ts` splits requests in two. A visitor without a session who opens
the catalogue, a book, a donor, the team or an information page goes to the
`PublicPages` entrypoint, and so does every photo under `/media`. Cloudflare
keeps those answers, so most visits run no render and read no database rows.
Everything else, including every signed-in reader, goes straight to the app.

Four rules keep the cache correct:

- The entry removes the cookies before it calls `PublicPages`, so a cached page
  never holds anything about a reader. `src/lib/public-pages.ts` lists the
  routes. Add a route there only when it looks the same to every visitor.
- `publishingAction` purges the cache after each success. A change that skips
  it, such as a script that writes to D1, can stay hidden from the first visitor
  after five minutes, who gets the old page while the new one renders.
- A page that failed while rendering is not kept. Neither is a book that does
  not exist, which gets status 404 here: its render has already started
  with 200.
- A page rendered by another version than the one that asked for it is not kept.
  While a deploy spreads, new code can reach old code, and the scripts that page
  names are gone soon after.

Each page carries its styles inside (`inlineCss` in `next.config.ts`). For some
seconds after a deploy, a page can come from one version and its files from the
other, which does not have them. A stylesheet in a file of its own would then be
missing, and the page would show without any style.

`exports` in `wrangler.jsonc` turns the cache on for `PublicPages` only. Static
files stay outside it, where they are free. Each deploy starts with an empty
cache.

Tooling configuration at the root: `mise.toml` (tool versions), `package.json`
(the scripts), `.oxfmtrc.json` (formatter, including Markdown), `.oxlintrc.json`
(linter), `knip.ts` (unused code and dependencies), `drizzle.config.ts` (schema
path and migration folder for `drizzle-kit`).
