# WhatsApp bot

Anyone can ask the bot for a book, an area or the hours of the room, in a public
group or in private. Readers with a linked account handle their loans there, and
librarians open the room, arrange their shifts, lend and receive.

The bot ([`bot/`](../bot)) is a Go program built on
[botkit](https://github.com/risinghq/botkit). It only carries messages. The site
understands them, decides who may do what, writes every text and records every
change, in [`src/features/chat/`](../src/features/chat). A command, a rule or a
text changes in the site, without touching the bot.

## What it answers

In private, the bot answers everything, and nobody needs a command: "¿tienen
óptica de Hecht?" searches, and "¿a qué hora abren?" gives the hours. In a group
it answers only a message that starts with `!`, mentions it or replies to it.

A list comes with numbers. For ten minutes, the person who asked can answer with
one of them.

There are three places: a private chat, the librarians' group and the public
group. Any group that is not the librarians' counts as public. A command written
where it does not belong is refused, so no reader's name reaches the public
group.

## Commands

For anyone, everywhere:

| Command           | Does                                                            |
| ----------------- | --------------------------------------------------------------- |
| `!libro halliday` | Searches by title, author, area or code, and says what is free. |
| `!temas [tema]`   | Lists the areas, or the books of one.                           |
| `!horario`        | Says whether the room is open, and the hours of the week.       |
| `!reglas`         | Explains how loans work, with the current rules.                |
| `!ayuda`          | Lists what this person can do in this chat.                     |

For a linked account, in private:

| Command            | Does                                                   |
| ------------------ | ------------------------------------------------------ |
| `!mis libros`      | Lists their loans and requests, and offers to renew.   |
| `!renovar [libro]` | Renews a loan.                                         |
| `!pedir [libro]`   | Asks for a book.                                       |
| `!avísame [libro]` | Writes to them once, when the book is available again. |
| `!desvincular`     | Unlinks the account.                                   |

For librarians, in private and in their group:

| Command                | Does                                                             |
| ---------------------- | ---------------------------------------------------------------- |
| `!abrir [hora]`        | Marks the arrival, and opens the room until that hour.           |
| `!cerrar`              | Marks the departure.                                             |
| `!turnos`              | Lists the shifts of the person who asks, and the free ones.      |
| `!cubro [día] [hora]`  | Takes a free shift. With one free shift, the rest is not needed. |
| `!cambio [día] [hora]` | Gives up a shift. With one shift, the rest is not needed.        |
| `!pendientes`          | Lists the requests to prepare and to hand over, as numbers.      |
| `!apartar CÓDIGO`      | Sets a copy aside for the reader who asked first.                |
| `!entregar CÓDIGO`     | Lends a copy that was set aside to its reader.                   |
| `!recibir CÓDIGO`      | Receives a copy.                                                 |

`!abrir` and `!cerrar` work in the public group too. `!prestar CÓDIGO CORREO`
works only in private, because it names the reader.

They follow the same rules as the site: [shifts](calendar.md) and
[loans](borrowing.md). A day is `hoy`, `mañana` or a weekday, and an hour is
`14` or `14:00`. A photo of the room with `!abrir` as its caption works too. The
photo stays in the group and the site does not receive it.

## Linking an account

In "Mi cuenta" anyone presses **Vincular WhatsApp**, and sends the bot the
message with the code that appears there. The code lasts 15 minutes and works
once. An account has one WhatsApp, and a WhatsApp one account. **Desvincular**
in the same place, or `!desvincular`, ends it.

The site stores the address that WhatsApp gives for that person, which holds
their number, and never shows it to anyone else.

## Notices

To the librarians' group:

| Notice                    | When                                           |
| ------------------------- | ---------------------------------------------- |
| Somebody opened the room  | At once, unless they did it in that group.     |
| Who has tomorrow's shifts | From 19:00 to 22:00, when tomorrow has any.    |
| Someone gave up a shift   | At once.                                       |
| The room should be open   | 15 minutes after the hour, if nobody is there. |
| A reader asked for a book | While the room is open.                        |

To the public group, where no person is named:

| Notice                           | When                                           |
| -------------------------------- | ---------------------------------------------- |
| The room is open                 | At once, unless it was opened from that group. |
| The room closed early            | When it closes 30 minutes or more before time. |
| Hours of the week, and new books | On Monday from 8:00 to 12:00.                  |

In private, to people with a linked account:

| Notice                                   | To          | When                                     |
| ---------------------------------------- | ----------- | ---------------------------------------- |
| Their book is ready, or was refused      | The reader  | At once.                                 |
| They took a book, or returned it         | The reader  | At once.                                 |
| A loan is due soon, late, or a week late | The reader  | With the emails, between 9:00 and 20:00. |
| A book they waited for is available      | The reader  | Between 9:00 and 20:00.                  |
| Their shift starts soon                  | A librarian | One hour before.                         |
| [Last week](reports.md)                  | An admin    | On Monday from 8:00.                     |

The bot asks for them every 20 seconds. The site works out what is due at that
moment ([`notices/`](../src/features/chat/notices)) and stores only what was
said, in `notices`. So after an outage the bot says what still matters, and
nothing old.

## The API

Both routes ask for `Authorization: Bearer <token>`.

| Route                   | Request                 | Answer                                                |
| ----------------------- | ----------------------- | ----------------------------------------------------- |
| `POST /api/bot/message` | `{ from, place, text }` | `{ ok, text, options }`                               |
| `GET /api/bot/notices`  |                         | `[{ key, to, text }]`                                 |
| `POST /api/bot/notices` | `{ key }`               | 204. The bot said that notice, and the site drops it. |

`place` is `direct`, `staff` or `public`. `ok` is false when the site refuses,
and a null `text` is silence. `options` holds the message that each number of a
list stands for. `to` is `staff`, `public` or the address of a person.

Whoever has the token can act as any linked person. It lives only on the server
of the bot, and the site has its hash.

## Run it

The bot needs a WhatsApp number of its own, never a person's, and a server that
is always on.

1. Make a token, and put its hash in `BOT_TOKEN_HASH` and the bot's number in
   `BOT_PHONE`, in [`wrangler.jsonc`](../wrangler.jsonc). Merge, so it deploys.
   Without `BOT_PHONE` the site does not offer to link an account.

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
   LIBRARY_PUBLIC_GROUP=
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
5. Add the number to the librarians' group and to the public one, and write
   `!horario` in each. The log (`journalctl --user -u bot216`) shows the address
   of the group, which ends in `@g.us`. Put them in `LIBRARY_GROUP` and
   `LIBRARY_PUBLIC_GROUP`, and restart. Until then the bot holds the notices for
   that group.

The session of WhatsApp is in `bot216.db`, in the same folder. It gives access
to the number: do not copy it. When WhatsApp ends the session, the bot stops
with status 78 and has to be paired again.

To try it without WhatsApp, set the same variables, with the address of a local
site, and run `./bot216 --repl`. It sends messages but no notices.
