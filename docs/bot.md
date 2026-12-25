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
always on.

1. In **Gestión → Sam**, press **Crear llave** and copy the two lines.
2. In `bot/`, run `go build -o bot216 .` and copy the program to
   `~/.local/share/bot216/` on the server. Beside it, write the two lines in a
   file `env` that only its owner can read, and add
   `BOTKIT_STORE_PATH=bot216.db`.
3. In that folder, pair the number, and enter the code on its phone, in _Linked
   devices_:

   ```bash
   set -a; . ./env; ./bot216 pair --phone +51999999999
   ```

4. Copy [`bot216.service`](../bot/bot216.service) to `~/.config/systemd/user/`
   and run `systemctl --user enable --now bot216`. Run `loginctl enable-linger`
   once, so it starts without a login. The page of Sam now says **Conectado**.
5. On the same page, add the number. "Mi cuenta" offers to link a WhatsApp from
   then on. Link yours.
6. Add Sam to the team's group and write `!grupo equipo` there. Write
   `!grupo público` in the public one.

`bot216.db` is the WhatsApp session and gives access to the number: do not copy
it. When WhatsApp ends the session, the program stops with status 78 and has to
be paired again.

To try Sam without WhatsApp, set the same variables, with the address of a local
site, and run `./bot216 --repl`. It sends messages but no notices.
