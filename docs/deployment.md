# Deployment

216 deploys to Cloudflare Workers through
[OpenNext](https://opennext.js.org/cloudflare). The Worker is `216`, defined in
[`wrangler.jsonc`](../wrangler.jsonc). Production is
<https://216.empirical.workers.dev>.

## Deploy

A merge to `master` deploys by itself. Cloudflare Workers Builds is connected to
this repository: it builds the Worker, applies pending migrations and uploads
it. Every other branch is uploaded as a version that serves no visitors. The
build and deploy commands are in the Cloudflare dashboard, in the settings of
the Worker, under _Builds_.

To deploy by hand, log in once with `bunx wrangler login`, then:

```bash
bun run deploy
```

It applies pending migrations to the production D1 database, builds the Worker
into `.open-next/` and uploads it. In both cases migrations run before the
upload, so a migration that fails stops the deploy before any new code is live.
Write migrations that work with the previous version of the code as well,
because the two run side by side for a moment.

`bun run build` builds without uploading. After it, `bun run preview` serves the
built Worker locally, with local D1 and R2.

## First deploy in a new account

1. Create the database: `bunx wrangler d1 create 216`. Put the returned
   `database_id` in `wrangler.jsonc` under `d1_databases`.
2. Create the bucket: `bunx wrangler r2 bucket create 216-storage`. Keep the
   binding name `_216_storage`.
3. Run `bun run deploy`. Migrations create the tables, but no categories or
   books: staff cannot register a title until the categories exist.
4. [Load the catalogue](#load-the-catalogue).
5. Set up the sender. See [Email](#email).
6. [Create the first admin](#accounts-from-the-terminal).

The images need no public bucket URL, because the Worker serves them.

## Load the catalogue

`bun run db:seed` writes to the local database only. To fill the production
database, render the same seed as one SQL file and apply it with Wrangler, after
the migrations:

```bash
bun run db:seed:production
```

`catalogue.sql` is ignored by git. It holds the categories, locations, donors,
titles and copies of the register, the links to the committed covers, and no
accounts. Every insert skips rows that exist, so the file is safe to apply again
and keeps edits the librarians made since. What the seed holds is in
[database](database.md#seeds).

New covers show after the page cache expires, or at once after a deploy. Deploy
the commit that adds a cover file before loading it, or its link has no image.

## Rebuild the catalogue

To start the catalogue again from the repository, first copy the photos that
librarians uploaded, commit them and deploy:

```bash
bun run cover --pull
```

Then empty the catalogue and load it. This deletes every loan, past and open.
Deleting a title also deletes its copies, images, requests and favorites.
Accounts stay.

```bash
bunx wrangler d1 execute DB --remote --command "DELETE FROM loans; DELETE FROM books; DELETE FROM locations; DELETE FROM donors; DELETE FROM categories WHERE parent_id IS NOT NULL; DELETE FROM categories"
bun run db:seed:production
```

Titles, copies and edits made in the app are not in the repository, so this
loses them. D1
[Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) can
return the database to an earlier minute:
`bunx wrangler d1 time-travel restore DB --timestamp <time>`.

## Email

Verification codes, reset codes and [loan reminders](borrowing.md#reminders)
leave through the `EMAIL` binding, which uses
[Cloudflare Email Service](https://developers.cloudflare.com/email-service/).
How they look is in [design](design.md#emails). There is no API key. The sender
is `biblioteca216@rising.sh`: `rising.sh` is a sending domain of the production
Cloudflare account, and the binding refuses every other sender.

To send from another domain, add it to Email Service in the Cloudflare account
of the Worker. Then change the address in `wrangler.jsonc` and in
[`mail.ts`](../src/lib/mail.ts).

## Accounts from the terminal

The first admin, and any account that cannot sign up by itself, is made with:

```bash
bun run account --email you@example.com --name "Your Name" --role admin --remote
```

It writes through Wrangler, so it uses the `bunx wrangler login` from
[Deploy](#deploy). It asks for the password twice, or reads it from stdin when
piped. The account is verified, so it signs in at `/auth/signin` without email.
If the email already belongs to an account, that account gets the role and keeps
its name; give a password to change it too. Leave out `--remote` to do the same
in the local database.

A program that has to use the site, such as a coding agent, gets its own account
this way, named as what it is and with the lowest role that does the job.
Suspend the account to cut its access. It signs in with one command:

```bash
bun run session --email agent@example.com --remote --out ~/.config/216/agent.json
agent-browser --state ~/.config/216/agent.json open https://216.empirical.workers.dev
```

The file is the browser state with the session cookie, so a browser that loads
it is already signed in. The command keeps the session in the file while it
works, and starts one when it does not. The file is as good as a password: keep
it out of the repository. Do not use this for another person's account.

Without `--remote` it signs in to the local site, as any of the
[demo accounts](database.md#seeds).

## Production database

Deploying applies migrations and nothing else. The demo seed never runs in
production, and the catalogue is loaded by hand (see
[Load the catalogue](#load-the-catalogue)). To look at the data:

```bash
bunx wrangler d1 execute DB --remote --command "SELECT count(*) FROM books"
```

D1 Time Travel restores the database to any minute of the last 7 days (30 on the
paid plan) with
`bunx wrangler d1 time-travel restore DB --timestamp=<unix time>`. Export a copy
before a migration that recreates a table:

```bash
bunx wrangler d1 export DB --remote --output backup.sql
```

See [database](database.md) for how to write a migration.
