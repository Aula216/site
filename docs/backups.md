# Backups

Every day at 03:00 in Lima the Worker writes an encrypted copy of the data to
the private bucket `216-backups`, and then sends it to every
[target outside Cloudflare](backup-targets.md). The code is in
[`src/lib/backup/`](../src/lib/backup).

| Copy                         | Holds                                           | Kept for |
| ---------------------------- | ----------------------------------------------- | -------- |
| `daily/<day>.sql.gz.age`     | The whole database                              | 35 days  |
| `monthly/<month>.sql.gz.age` | The whole database, on the first run of a month | 400 days |
| `photos/<key>`               | Each photo uploaded to the site                 | Always   |

The bucket refuses to delete or replace a copy younger than 30 days, even when
the Worker asks.

At 08:00 the Worker lists the copies in Cloudflare and in each target. When one
of them has no copy of today or yesterday, every admin gets an email that says
which.

## The key of the copies

The copies hold names, emails and loans, so they are encrypted with
[age](https://age-encryption.org). The Worker has only the public key, in
`BACKUP_RECIPIENTS` of [`wrangler.jsonc`](../wrangler.jsonc). It can write
copies and cannot read them.

The private key opens every copy. Keep it in two places outside Cloudflare and
outside the servers that hold copies, such as a password manager. Without it the
copies are lost. Never put it, or an open copy, in the repository or in a chat.

To change the key, or in a new installation:

```bash
age-keygen -pq=false -o backup.key
```

Put the public key it prints in `BACKUP_RECIPIENTS`. The list takes several, and
any of their private keys opens a copy. Keep the old private key as long as
there are copies made for it. `-pq=false` gives a short key; age older than 1.4
does not have that option and does not need it.

## Undoing a recent mistake

For something that happened in the last 7 days, D1 can go back to any minute.
Everything written after that minute is lost:

```bash
bunx wrangler d1 time-travel restore DB --timestamp=2026-12-26T15:00:00Z
```

## Restoring a copy

Use this when the database is gone or the mistake is older. The live database is
not touched until the last step.

1. Download the copy, from Cloudflare or from the website of a target. On your
   own server it is a file in `data/copies/daily/`.

   ```bash
   bunx wrangler r2 object get 216-backups/daily/2026-12-26.sql.gz.age --remote --file copy.sql.gz.age
   ```

2. Open it and load it into a new database:

   ```bash
   age -d -i backup.key copy.sql.gz.age | gunzip > copy.sql
   bunx wrangler d1 create 216-restored
   bunx wrangler d1 execute 216-restored --remote --file copy.sql
   ```

3. Compare it with what you expect:

   ```bash
   bunx wrangler d1 execute 216-restored --remote --command \
     "SELECT (SELECT count(*) FROM books) AS books, (SELECT count(*) FROM loans) AS loans, (SELECT max(lent_at) FROM loans) AS last_loan"
   ```

4. Put the `database_id` and the name of the new database in `wrangler.jsonc`
   and merge the change. The deploy applies the migrations that are newer than
   the copy.
5. Delete `copy.sql`.

Everyone signs in again, because a copy holds no sessions or codes. To recover
only some rows, stop after step 3 and copy them by hand.

A lost photo goes back to the same key in `216-storage`:

```bash
bunx wrangler r2 object get 216-backups/photos/<key> --remote --file photo
bunx wrangler r2 object put 216-storage/<key> --remote --file photo --content-type image/webp
```

## When the copies stop

The logs of the Worker show a `Backup:` line for the copy of the day and one for
each target. In the Cloudflare dashboard, open the Worker `216`, then
_Observability_, and look for the run of 08:00 UTC. The error of a target has
its name and what it answered. The next run makes the copy of its own day and
sends the targets what they lack, so nothing has to be repeated by hand.

## Creating the bucket

A new installation needs the bucket and its rules once:

```bash
bunx wrangler r2 bucket create 216-backups
bunx wrangler r2 bucket lifecycle add 216-backups daily daily/ --expire-days 35
bunx wrangler r2 bucket lifecycle add 216-backups monthly monthly/ --expire-days 400
bunx wrangler r2 bucket lock add 216-backups keep-30-days "" --retention-days 30
```
