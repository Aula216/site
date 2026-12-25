# Deployment

216 runs on Cloudflare Workers through
[OpenNext](https://opennext.js.org/cloudflare). Production is
<https://216.empirical.workers.dev>.

## Deploy

A merge to `master` deploys by itself. Cloudflare Workers Builds applies pending
migrations, then uploads the Worker, so a migration that fails stops the deploy.
Every other branch is uploaded as a version that serves no visitors. The
commands it runs are in the settings of the Worker, under _Builds_.

Write migrations that work with the previous version of the code as well,
because the two run side by side for a moment.

To deploy by hand, log in once with `bunx wrangler login`, then run
`bun run deploy`. To try the built Worker locally, run `bun run build` and
`bun run preview`.

## First deploy in a new account

1. Create the database: `bunx wrangler d1 create 216`. Put the returned
   `database_id` in `wrangler.jsonc` under `d1_databases`.
2. Create the bucket: `bunx wrangler r2 bucket create 216-storage`. Keep the
   binding name `_216_storage`.
3. Set up the [sender](#email).
4. Run `bun run deploy`. Migrations create the tables, but no categories or
   books: staff cannot register a title until the categories exist.
5. Load the categories and the catalogue from another installation:
   `bunx wrangler d1 export` writes them as SQL.
6. [Create the first admin](#accounts-from-the-terminal).

## Email

Every email leaves through the `EMAIL` binding, which uses
[Cloudflare Email Service](https://developers.cloudflare.com/email-service/).
There is no API key. The sender is `biblioteca216@rising.sh`, and the binding
refuses every other one.

To send from another domain, add it to Email Service in the Cloudflare account
of the Worker. Then change the address in `wrangler.jsonc` and in
[`mail.ts`](../src/lib/mail.ts).

## Accounts from the terminal

The first admin, and any account that cannot sign up by itself, is made with:

```bash
bun run account --email you@example.com --name "Your Name" --role admin --remote
```

It asks for the password twice, or reads it from stdin when piped. The account
is verified. If the email already belongs to an account, that account gets the
role and keeps its name; give a password to change it too. Leave out `--remote`
to do the same in the local database.

A program that has to use the site, such as a coding agent, gets its own account
this way, named as what it is and with the lowest role that does the job.
Suspend the account to cut its access. It signs in with one command:

```bash
bun run session --email agent@example.com --remote --out ~/.config/216/agent.json
agent-browser --state ~/.config/216/agent.json open https://216.empirical.workers.dev
```

The file holds the session, so it is as good as a password: keep it out of the
repository. Do not use this for another person's account. Without `--remote` it
signs in to the local site, as any of the
[demo accounts](database.md#demo-data).

## Production database

To look at the data:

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
