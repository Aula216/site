# Sam, the WhatsApp bot

Sam answers for the library on WhatsApp: whether a book is in, when the room
opens, what a reader has at home. Librarians open the room, take shifts, lend
and receive from the same chat.

The program in [`bot/`](../bot) only carries messages, on top of
[botkit](https://github.com/risinghq/botkit). The site understands them, decides
who may do what, writes every text and records every change, in
[`src/features/chat/`](../src/features/chat). So a new command or a new text
needs no change to the bot.

## Talking to Sam

In private Sam answers everything, and nobody needs a command: "¿tienen óptica
de Hecht?" searches. In a group Sam answers a message that starts with `!` or
with "Sam", mentions it, or replies to it. `!ayuda` lists what that person can
do in that chat.

A list comes with numbers. For ten minutes, the person who asked can answer with
one of them.

## What is allowed where

| Place                 | Who        | What                                                       |
| --------------------- | ---------- | ---------------------------------------------------------- |
| Anywhere              | Anyone     | Books, areas, hours and rules.                             |
| Private               | Linked     | Their loans, requests and waits.                           |
| Private, team's group | Librarians | The room, shifts, requests and copies.                     |
| Private               | Librarians | `!prestar`, because it names the reader.                   |
| A group               | Admins     | `!grupo equipo` and `!grupo público`, which choose groups. |

Any group that is not the team's counts as public. A command written where it
does not belong is refused, so no reader's name reaches a public group. Notices
to the public group name nobody either. What each person may do follows the
rules of the site for [shifts](calendar.md) and [loans](borrowing.md).

## Linking an account

**Vincular WhatsApp**, in "Mi cuenta", gives a message with a code to send to
Sam. The code lasts 15 minutes and works once. An account has one WhatsApp, and
a WhatsApp one account. The account gets an email when that happens. The site
stores the address WhatsApp gives for the person, which holds their number, and
never shows it to anyone else.

## Notices

Sam asks the site every 20 seconds what there is to say. The site works that out
from the present state ([`notices/`](../src/features/chat/notices)) and stores
only the keys of what was said. After an outage Sam says what still matters, and
nothing old.

## The API

Both routes take `POST` and ask for `Authorization: Bearer <key>`.

| Route              | Request                 | Answer                  |
| ------------------ | ----------------------- | ----------------------- |
| `/api/bot/message` | `{ from, group, text }` | `{ ok, text, options }` |
| `/api/bot/notices` | `{ said }`              | `[{ key, to, text }]`   |

`group` is the address of the group, or null in private. `ok` is false when the
site refuses, and a null `text` is silence. `options` holds the message that
each number of a list stands for. `said` holds the keys of the notices sent
since the last call, and the answer is what is still due, with the address to
send it to.

Whoever has the key can act as any linked person, so it lives only on Sam's
server. The site keeps its hash. An admin changes or ends it at once in
**Gestión → Sam**.

## Setting it up

Sam needs a WhatsApp number of its own, never a person's, and a server that is
always on, with Docker.

1. On the server, make a folder `sam` with the two files of
   [Deploying a bot](https://github.com/risinghq/botkit/blob/master/docs/deploy.md),
   and a file `.env` beside them:

   ```bash
   IMAGE=ghcr.io/aula216/sam:latest
   BOTKIT_CHATS=
   ```

   The empty `BOTKIT_CHATS` lets Sam answer in every chat of its number.

2. Run `docker compose up -d`, then `docker compose logs bot`. Open the link of
   the log on the server. It leads to Sam's own website, which asks for what is
   missing.
3. In **Gestión → Sam** of the library, press **Crear llave**. Write its two
   values in **Settings**, on Sam's website.
4. Link the WhatsApp number there, with the QR code or with a code to type on
   the phone. **Gestión → Sam** now says **Conectado**.
5. In **Gestión → Sam**, add the number. "Mi cuenta" offers to link a WhatsApp
   from then on. Link yours.
6. Add Sam to the team's group and write `!grupo equipo` there. Write
   `!grupo público` in the public one.

When WhatsApp ends the session, Sam's website offers to link the number again.
For another link to the website, run `docker compose exec bot bot sign-in`. The
page of botkit also has the updates and the backup. A backup gives access to the
number, so keep it private.

To try Sam without WhatsApp, run this in `bot/`, with the address and the key of
a local site. It sends messages but no notices.

```bash
LIBRARY_URL=http://localhost:3000 LIBRARY_TOKEN=sam_key go run . --repl
```
