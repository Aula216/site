# WhatsApp bot

Librarians open the room and arrange their shifts from the WhatsApp they already
use, and the bot tells their group what needs someone.

The bot ([`bot/`](../bot)) is a Go program built on
[botkit](https://github.com/risinghq/botkit). It only carries messages. The site
decides who may do what, writes every text and records every change, in
`src/features/chat/`. A rule or a text changes in the site, without touching the
bot.

## Linking an account

A command works only for somebody whose WhatsApp is linked to an account that
can take shifts. In "Mis libros", under _Cuenta_, a librarian presses **Vincular
WhatsApp**, and sends the bot the message with the code that appears there. The
code lasts 15 minutes and works once. An account has one WhatsApp, and a
WhatsApp one account. **Desvincular** in the same place ends it.

The site stores the address that WhatsApp gives for that person, which holds
their number, and never shows it to anyone else.

## Commands

| Command                | Does                                                             |
| ---------------------- | ---------------------------------------------------------------- |
| `!abrir [hora]`        | Marks the arrival, and opens the room until that hour.           |
| `!cerrar`              | Marks the departure.                                             |
| `!turnos`              | Lists the shifts of the person who asks, and the free ones.      |
| `!cubro [día] [hora]`  | Takes a free shift. With one free shift, the rest is not needed. |
| `!cambio [día] [hora]` | Gives up a shift. With one shift, the rest is not needed.        |
| `!vincular CÓDIGO`     | Links the account. Only in a private chat with the bot.          |
| `!ayuda`               | Lists the commands.                                              |

They follow the same rules as the buttons on [Hoy and Turnos](calendar.md). A
day is `hoy`, `mañana` or a weekday, and an hour is `14` or `14:00`.

`!abrir` answers with what waits at the desk. A photo of the room with `!abrir`
as its caption works too: the photo stays in the group and the site does not
receive it.

## Notices

| Notice                    | To         | When                                                  |
| ------------------------- | ---------- | ----------------------------------------------------- |
| Who has tomorrow's shifts | Group      | From 19:00 to 22:00, when tomorrow has any.           |
| Someone gave up a shift   | Group      | At once.                                              |
| The room should be open   | Group      | 15 minutes after the hour, if nobody is there.        |
| A reader asked for a book | Group      | While the room is open.                               |
| Your shift starts soon    | In private | One hour before, to people with a linked account.     |
| [Last week](reports.md)   | In private | On Monday from 8:00, to admins with a linked account. |

The bot asks for them every 20 seconds. The site works out what is due at that
moment ([`notices.ts`](../src/features/chat/notices.ts)) and stores only what
was said, in `notices`. So after an outage the bot says what still matters, and
nothing old.

## The API

Both routes ask for `Authorization: Bearer <token>`.

| Route                   | Request                   | Answer                                                |
| ----------------------- | ------------------------- | ----------------------------------------------------- |
| `POST /api/bot/command` | `{ from, command, args }` | `{ ok, text }`. `ok` is false when the site refuses.  |
| `GET /api/bot/notices`  |                           | `[{ key, to, text }]`. `to` is null for the group.    |
| `POST /api/bot/notices` | `{ key }`                 | 204. The bot said that notice, and the site drops it. |

Whoever has the token can act as any linked librarian. It lives only on the
server of the bot, and the site has its hash.

## Run it

The bot needs a WhatsApp number of its own, never a person's, and a server that
is always on.

1. Make a token, and put its hash in `BOT_TOKEN_HASH` and the bot's number in
   `BOT_PHONE`, in [`wrangler.jsonc`](../wrangler.jsonc). Merge, so it deploys.

   ```bash
   openssl rand -hex 32 | tr -d '\n' > token
   sha256sum token
   ```

2. In `bot/`, run `go build -o bot216 .` and copy the program to
   `~/.local/share/bot216/` on the server. Write `env` beside it, readable only
   by its owner, and delete the file `token`:

   ```ini
   LIBRARY_URL=https://216.empirical.workers.dev
   LIBRARY_TOKEN=<token>
   LIBRARY_GROUP=
   BOTKIT_STORE_PATH=bot216.db
   ```

3. In that folder, pair the number, and enter the code on its phone, in _Linked
   devices_:

   ```bash
   set -a; . ./env; ./bot216 pair --phone +51999999999
   ```

4. Copy [`bot216.service`](../bot/bot216.service) to `~/.config/systemd/user/`
   and run `systemctl --user enable --now bot216`. Run `loginctl enable-linger`
   once, so it starts without a login.
5. Add the number to the librarians' group and write `!turnos` there. The log
   (`journalctl --user -u bot216`) shows the address of the group, which ends in
   `@g.us`. Put it in `LIBRARY_GROUP` and restart. Until then the bot holds the
   notices for the group.

The session of WhatsApp is in `bot216.db`, in the same folder. It gives access
to the number: do not copy it. When WhatsApp ends the session, the bot stops
with status 78 and has to be paired again.

To try it without WhatsApp, set the same variables, with the address of a local
site, and run `./bot216 --repl`. It sends commands but no notices.
