# Configuration

The Worker gets its settings from [`wrangler.jsonc`](../wrangler.jsonc). Its
only secrets are the [backup targets](backup-targets.md), one
`BACKUP_TARGET_<NAME>` each. The variable `BACKUP_RECIPIENTS` holds the
[public key of the copies](backups.md#the-key-of-the-copies).

| Binding                 | Type       | Used for                                                    |
| ----------------------- | ---------- | ----------------------------------------------------------- |
| `DB`                    | D1         | The database.                                               |
| `_216_storage`          | R2 bucket  | Book images, served at `/media`.                            |
| `BACKUPS`               | R2 bucket  | The [daily copies](backups.md). Private.                    |
| `ASSETS`                | Assets     | Static files.                                               |
| `EMAIL`                 | Email      | Every email, only from one sender address.                  |
| `WORKER_SELF_REFERENCE` | Service    | The Worker calling itself, used by OpenNext.                |
| `MCP_CALLS`             | Rate limit | Calls to the [MCP server](mcp.md#limits), for each network. |
| `BOT_MESSAGES`          | Rate limit | Messages to [Sam](bot.md), for each person: 30 a minute.    |

`bun run dev` and `bun run preview` simulate all of these locally and keep their
state in `.wrangler/state`. No email leaves the machine: `dev` logs the message
and `preview` writes it to a file whose path it prints.

Settings for the scripts go in `.env.local`, copied from
[`.env.example`](../.env.example).

## Images

The covers in `public/covers/` are static files, one `<code>.webp` per title. A
change of a cover on the site goes to R2, and the database stores its path.
`/media` serves it with a one-year immutable cache and headers that stop the
browser from running an upload as a page.

## Runtime version

`compatibility_date` must not be later than the `workerd` release bundled by
`wrangler`, or `wrangler` refuses to start. When you upgrade `wrangler`, move
the date forward to that release date and run `bun run check` and
`bun run preview`.

After you change `wrangler.jsonc`, run `bun run typegen`. It writes
`worker-configuration.d.ts`, which git ignores.
