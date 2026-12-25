# Architecture

216 is a Next.js App Router application on Cloudflare Workers. Pages render on
the server, and the browser calls server actions for every mutation. Cloudflare
D1 (SQLite) holds the data and R2 holds the images. Two HTTP APIs serve
programs: `src/app/api/bot/`, for [Sam](bot.md), and `src/app/mcp/`, for
[AI assistants](mcp.md).

```text
browser
  └─ src/app/**                 routes: server pages + client components
       ├─ server page read ──── service.ts or repository.ts
       └─ client mutation ───── actions.ts: validate, authorize
                                  └─ service.ts: rules and revalidation
                                       └─ repository.ts: Drizzle queries
                                            └─ src/lib/db/index.ts: connection
```

## Where code lives

| Path                    | Owns                                                                      |
| ----------------------- | ------------------------------------------------------------------------- |
| `src/app/(site)/`       | The readers' site. `/` is the catalogue.                                  |
| `src/app/(simple)/`     | Sign-in and the information pages.                                        |
| `src/app/(own)/`        | A person's own pages, inside the panel for staff and the site for others. |
| `src/app/(staff)/`      | The panel: `/hoy` and one page per job under `/admin`.                    |
| `src/features/`         | One folder per subject, with its rules, queries and components.           |
| `src/components/`       | What several features show. `ui/` is the design system.                   |
| `src/lib/`              | What every feature may use: database, storage, mail, dates.               |
| `src/seed/`, `scripts/` | Local demo data, and accounts from the terminal.                          |
| `src/testing/`          | A temporary D1 with every migration applied, and rows for tests.          |
| `bot/`                  | Sam, a Go program that runs on a server of its own.                       |

A feature has the same files everywhere, and a file that grows becomes a folder
with the same name.

| File            | Responsibility                                                   |
| --------------- | ---------------------------------------------------------------- |
| `actions.ts`    | Server actions. Parse input with Zod, check the role, call down. |
| `service.ts`    | Logic that is more than one query, and cache revalidation.       |
| `repository.ts` | Drizzle queries for the feature.                                 |
| `schemas.ts`    | Zod schemas for action input.                                    |
| `components/`   | Components that belong to the feature.                           |

## Boundaries

- Features import each other one way, in the order that
  [`lint/layers.js`](../lint/layers.js) lists, and the linter refuses the rest.
  A page joins what two features know. Tests may cross.
- Every action that changes data goes through a wrapper that checks the
  [permission](auth.md#permissions) before it parses the input.
- Client components never import a repository.
- D1 is reached only through `getDb` in
  [`src/lib/db/index.ts`](../src/lib/db/index.ts), and R2 only through
  [`src/lib/storage.ts`](../src/lib/storage.ts). The jobs of `src/worker.ts`
  have no request, so they take their bindings as arguments. The seed and the
  account script run outside the Worker and reach D1 through Wrangler.
- Stored image URLs are paths: `/media/<key>` for an upload in R2, which
  `src/app/media/` serves, and `/covers/<code>.webp` for a committed file.

## Shared state

Several requests change the same rows at once. Every transition is one SQL
statement or one `db.batch` (D1 runs a batch as a transaction), with its
condition in the `WHERE` clause. A service never reads a state, decides, and
then writes. A transition whose condition fails changes nothing and reports that
it did not happen. Unique indexes stop the races that remain, and the insert
that loses writes no row.

Only `features/loans/repository/` and `features/recovery/repository.ts` change
the state of a request or a loan, except that joining two titles expires their
late holds.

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

Time closes things by itself, so no job has to. A copy set aside is free the
moment `held_until` passes, before any row says `expired`. The room is closed
once the hour a librarian gave has passed. `rate_limit` rows are deleted by the
next attempt.

Three writes are safe to repeat. `setHeart` takes the state it wants and not a
toggle. A shelf check gives each copy one mark, and only a lendable copy without
one becomes `missing`. A reminder is one row for a loan, a date and a kind; its
`sent_at` is written after the send, so a run that dies between the two repeats
that email.

Every change that staff make adds a row to the [log](auth.md#log-of-changes) in
the batch of the change (`recordEvent`), so a refused change leaves none.

## The public page cache

`src/worker.ts` splits requests in two. A visitor without a session who opens a
public page goes to the `PublicPages` entrypoint, and so does every photo under
`/media`. Cloudflare keeps those answers, so most visits run no render and read
no database rows. Everything else goes straight to the app.

- The entry removes the cookies before it calls `PublicPages`, so a cached page
  never holds anything about a reader. `src/lib/public-pages.ts` lists the
  routes. Add one only when it looks the same to every visitor.
- `publishingAction` purges the cache after each success. A script that writes
  to D1 does not, so its change can stay hidden from the first visitor after
  five minutes.
- A page that failed while rendering, a book that does not exist, and a page
  rendered by another version than the one that asked for it are not kept.

Each page carries its styles inside (`inlineCss` in `next.config.ts`), because
for some seconds after a deploy a page can come from one version and its files
from the other. Each deploy starts with an empty cache.
