# Backups

Every day at 03:00 in Lima the Worker writes a copy of the data to the private
bucket `216-backups`. The code is in [`src/lib/backup/`](../src/lib/backup).

| Copy                  | Holds                                           | Kept for |
| --------------------- | ----------------------------------------------- | -------- |
| `daily/<day>.sql`     | The whole database                              | 35 days  |
| `monthly/<month>.sql` | The whole database, on the first run of a month | 400 days |
| `photos/<key>`        | Each photo uploaded to the site                 | Always   |

The bucket refuses to delete or replace a copy younger than 30 days, even when
the Worker asks. The copies hold names, emails and loans: never put one in the
repository or in a chat.

At 08:00 the Worker looks at the date of the newest copy. When it is older than
two days, every admin gets an email.

## Undoing a recent mistake

For something that happened in the last 7 days, D1 can go back to any minute.
Everything written after that minute is lost:

```bash
bunx wrangler d1 time-travel restore DB --timestamp=2026-12-26T15:00:00Z
```

## Restoring a copy

Use this when the database is gone or the mistake is older. The live database is
not touched until the last step.

1. Download the copy and load it into a new database:

   ```bash
   bunx wrangler r2 object get 216-backups/daily/2026-12-26.sql --remote --file copy.sql
   bunx wrangler d1 create 216-restored
   bunx wrangler d1 execute 216-restored --remote --file copy.sql
   ```

2. Compare it with what you expect:

   ```bash
   bunx wrangler d1 execute 216-restored --remote --command \
     "SELECT (SELECT count(*) FROM books) AS books, (SELECT count(*) FROM loans) AS loans, (SELECT max(lent_at) FROM loans) AS last_loan"
   ```

3. Put the `database_id` and the name of the new database in `wrangler.jsonc`
   and merge the change. The deploy applies the migrations that are newer than
   the copy.
4. Delete `copy.sql`.

Everyone signs in again, because a copy holds no sessions or codes. To recover
only some rows, stop after step 2 and copy them by hand.

A lost photo goes back to the same key in `216-storage`:

```bash
bunx wrangler r2 object get 216-backups/photos/<key> --remote --file photo
bunx wrangler r2 object put 216-storage/<key> --remote --file photo --content-type image/webp
```

## When the copies stop

The logs of the Worker show one `Backup:` line per day. In the Cloudflare
dashboard, open the Worker `216`, then _Observability_, and look for the run of
08:00 UTC. The next run makes the copy of its own day, so nothing has to be
repeated by hand.

## Creating the bucket

A new installation needs the bucket and its rules once:

```bash
bunx wrangler r2 bucket create 216-backups
bunx wrangler r2 bucket lifecycle add 216-backups daily daily/ --expire-days 35
bunx wrangler r2 bucket lifecycle add 216-backups monthly monthly/ --expire-days 400
bunx wrangler r2 bucket lock add 216-backups keep-30-days "" --retention-days 30
```
