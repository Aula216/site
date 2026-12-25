# Database

216 stores everything in Cloudflare D1, which is SQLite, through Drizzle. The
tables, their columns and their indexes are in
[`src/lib/db/schema/`](../src/lib/db/schema), and the SQL that creates them is
in [`migrations/`](../migrations).

| Command                         | Does                                                               |
| ------------------------------- | ------------------------------------------------------------------ |
| `bun run db:migrate`            | Apply pending migrations to the local database.                    |
| `bun run db:migrate:production` | Apply pending migrations to the production database.               |
| `bun run db:generate`           | Write a new migration from the difference to the schema files.     |
| `bun run db:seed`               | Add the demo accounts, catalogue and covers to the local database. |
| `bun run db:reset`              | Delete the local data, then migrate and seed.                      |
| `bun run account`               | Create an account or set its role. `--remote` targets production.  |

`bun run dev` migrates first. The local database lives in `.wrangler/state`.

## Changing the schema

1. Edit a file in `src/lib/db/schema/`. Export new tables from
   `schema/index.ts`.
2. Run `bun run db:generate`. Read the new file in `migrations/`: SQLite cannot
   alter every column in place, so drizzle-kit may recreate a table, and a
   recreated table loses rows unless you copy them.
3. Run `bun run db:migrate` and check the app locally.
4. Commit the schema change with the migration. Never edit a migration that has
   been applied in production; add a new one.

## Demo data

`bun run db:seed` ([`run.ts`](../src/seed/run.ts)) only writes to the local
database. It never overwrites a row, so it is safe to repeat. It adds a
catalogue with its covers, and three accounts whose email is already verified:

| Email                    | Role      |
| ------------------------ | --------- |
| `admin@unmsm.edu.pe`     | admin     |
| `librarian@unmsm.edu.pe` | librarian |
| `student@unmsm.edu.pe`   | user      |

They share one password: `SEED_PASSWORD`, or `password123` when it is unset.

## Writing queries

- Ids are text UUIDs that the app generates. Timestamps are integers in
  milliseconds, which Drizzle reads as `Date`.
- D1 allows 100 bound parameters per statement. Code that selects rows "in a
  list of ids" uses a subquery or a join, not `IN (?, ?, …)`.
- A subquery that counts rows for the outer table must name the outer column
  with `outer()` from [`qualified.ts`](../src/lib/db/qualified.ts). Drizzle
  drops the table name in a single-table query, and an unqualified `id` inside
  the subquery refers to the subquery's own table.
- A rule that two requests could break at once is a unique index. Insert and
  handle the conflict instead of checking first. See
  [shared state](architecture.md#shared-state).
- A loan outlives what it points to. Its foreign keys are `RESTRICT`, so nothing
  deletes a person or a title that has loans.
- A list costs the same number of statements however many rows it shows.
  [`query-plans.test.ts`](../src/features/books/query-plans.test.ts) and
  [`desk.test.ts`](../src/features/loans/desk.test.ts) assert the plans of the
  catalogue and the loan desk, so a query that stops using its index fails.
