# Borrowing

A reader asks for a title on the site, or walks in and takes a book at the door.
Asking and holding a book are two things, so they are two tables. A **request**
(`requests`) is a wish for a title. A **loan** (`loans`) is one physical copy in
the hands of one person. A loan may answer a request or have none. Copies and
their states are described in [catalogue](catalogue.md).

## Flow

1. A signed-in reader with a verified email opens a title with a lendable copy
   and presses **Pedir prestado**, optionally with a note. The request is
   `waiting`.
2. A librarian takes the copy off the shelf and presses **Apartar** on
   [Hoy](#hoy). The request becomes `set_aside`: the copy waits for that reader
   through the next open days and counts as taken for everyone else.
   **Rechazar** needs a reason of 1 to 300 characters, which the reader sees.
   Either answer goes to the reader by email at once
   ([`request-mail.ts`](../src/features/loans/request-mail.ts)). The answer
   stands when the mail fails.
3. The reader comes for the book and the librarian presses **Entregar**, or
   lends the copy by its code. The request becomes `collected` and the loan
   starts. When nobody comes, the request is `expired` and the copy is free
   again. Nothing has to run for that: a copy is held only while its date is
   ahead, and the next request or set-aside marks the late rows.
4. The loan is due at the end of its last day in Lima, or of the next day the
   library opens, so a book brought back on its last day is never late. An admin
   sets [how many days](#loan-rules) a loan lasts.
5. The copy comes back and a librarian presses **Recibir**. The loan ends with
   the outcome `returned` and stays as history. **Deshacer** reopens it unless
   the copy has gone to someone else since.

Two days before the date the reader can still ask for more time, and after it
the book is [to be recovered](#por-recuperar).

A person who has an overdue book can neither ask for another nor be lent one,
and neither can a suspended person.

The actions are in
[`features/loans/actions.ts`](../src/features/loans/actions.ts). Each change is
one guarded batch, so two librarians cannot lend the same copy. The one who
loses the race reads why: who has the copy, or who it waits for. The conditions
and the indexes behind them are in [Architecture](architecture.md#shared-state).

## Loan rules

An admin sets three rules in **Reglas de préstamo** (`/admin/loan-rules`), kept
in the one row of `loan_rules`:

| Rule                   | Values      | At first |
| ---------------------- | ----------- | -------- |
| Days of a loan         | 0 to 60     | 14       |
| Renewal                | Once, never | Once     |
| Open days a copy waits | 1 to 14     | 2        |

A loan of 0 days is due the day it is lent and has no renewal. A change applies
to what is lent, renewed or set aside from then on, and moves no date already
given. The site says the current rule wherever it explains loans, the terms
included. The [calendar](calendar.md#loan-dates) has the exact dates.

## Hoy

`/hoy` is the first page of staff. The navigation shows beside it how many
requests wait. Under the title it says whether the room is open, and the button
beside it [opens or closes it](calendar.md#attendance). Then comes the search
that [lends and receives](#prestar-y-recibir), the lists of what the day asks
for, and the shifts of today. The [study groups](calendar.md#study-groups) that
have the room today come first. An empty list is not shown:

- **Por preparar**: waiting requests, oldest first, with the copy to fetch (the
  lowest-numbered lendable one, with its code, volume and place). A choice
  appears only when the title has more than one lendable copy. A title with none
  says _Sin ejemplares libres_ and offers only **Rechazar**.
- **Para recoger**: copies set aside, the first to be freed on top.
- **Vencen hoy**: loans due today.

## Prestar y recibir

One search lends and receives. It is on Hoy, and opens over any other page of
staff with Ctrl K or the **Prestar** button of the navigation. It finds copies
by the code on the spine, the title, the author or the person who has them, from
two characters on, and shows at most eight. The state of each copy decides what
it offers:

- **Prestar**, for a copy in the room, asks who takes it, found by name or
  email. **Persona nueva** registers someone with a name and an email. That
  account has no password until the person makes one through
  [password reset](auth.md#password-reset). An open request of that person for
  the title is closed by the loan.
- **Entregar**, for a copy set aside, lends it to the reader it waits for.
- **Recibir**, for a copy that is out, ends the loan. When another reader waits
  for the title, the confirmation says so.

A missing copy, or one in repair, is listed with its state and offers nothing.
The arrow keys choose a copy and Enter does what it offers, so a scanner that
types the code and Enter needs no other key.

The button in the field opens the camera and reads the
[QR on the book](catalogue.md#labels). It fills the search, and the librarian
still presses what the copy offers. The camera of the phone itself reads the
same QR, and a librarian who opens that link gets Hoy with the copy found.

## Renewing

A reader presses **Renovar** on `/profile`, once per loan, unless the
[rules](#loan-rules) allow no renewal. The loan gets the days of a new loan
counted from its due date, or until the next day the library opens, so renewing
early loses nothing. It is refused once the loan is overdue, and while the
readers who wait for the title outnumber its lendable copies. The condition is
`loanIsRenewable` in [`sql.ts`](../src/features/loans/repository/sql.ts), which
both the button and the change use.

## Reminders

The site writes to the reader about each due date up to three times:

| Email          | When                                       |
| -------------- | ------------------------------------------ |
| `due_soon`     | From two days before, through the due day. |
| `overdue`      | From the day after.                        |
| `overdue_week` | From the seventh day after.                |

A cron runs every hour from 09:00 to 18:00 in Lima and sends what is due
([`reminders.ts`](../src/features/recovery/reminders.ts)). Each email is a row
in `reminders`, keyed by loan, due date and kind, so an hour that runs twice
sends nothing twice. A reminder that was not sent is dropped when the book comes
back or its date moves, and a new date starts again. A run sends 50 emails and
leaves the rest for the next hour. An address that refuses five times is left to
the librarians. In the break between [terms](calendar.md#loan-dates) nothing is
sent until two days before the next one, on WhatsApp either.

## Por recuperar

`/admin/recovery` lists every overdue loan, the oldest first, with the days
late, what to do next and who has the case. Each row opens the case at
`/admin/recovery/[id]`. It tells what happened, newest first: the loan, the
emails the site sent and the contacts of the librarians. Beside that are the
email of the reader, the copy and the day to write again.

- **Anotar contacto** saves how the librarian reached the reader, what they
  answered and, optionally, the day to write again. The first person to write
  has the case. Contacts are seen only by staff.
- **Tomar el caso** puts it in your name, whoever had it.
- **Recibir** ends the loan as at the door.
- **Decidir**, for an admin, gives more time or closes the loan as `lost` (the
  reader lost it) or `written_off` (it could not be recovered). Closing marks
  the copy `missing` and lets the reader borrow again. After 30 days late the
  case says _Falta decidir_.

**Perdidos** (`/admin/missing`) lists the missing copies with their place and
the last person who had them. Whoever finds a book looks for it by title or
code, and **Apareció** makes it `present` again.

## Revisión

`/admin/check` is the check of the shelves, to find which books are missing. One
is open at a time and everyone on staff works on the same one, each on a
different shelf. It can take several days. The list has every bay in the order
one walks them, and last the copies without a place.

In a bay, **Escanear** keeps the camera open and reads the
[labels](catalogue.md#labels) of the spines, many in one pass. The tone differs
for a book that does not belong to the bay. A code can be typed too, and
**Está** marks a book whose label cannot be read. The codes are sent while the
person goes on. If the connection fails they wait in the open page until
**Reintentar**.

- **Avisos** lists what does not match: a book of another place, one that is on
  loan or set aside, or an unknown code. **Recibir** ends the loan, and **Queda
  aquí** makes this bay the place of the copy.
- **Ya no hay más** marks the books that were not seen as `missing`, after a
  dialog that names them. They go to **Perdidos**. Reading one later makes it
  `present` again.
- Books on loan, set aside or in repair are not expected on the shelf.

**Terminar** closes the check. The bays nobody visited stay as they were.

## Loan desk

**Préstamos** (`/admin/loans`) lists every copy that is out by due date, so the
overdue ones come first. An overdue loan says how many days late it is in words,
with the reader's email as a link. The page shows 25 rows, chosen by `?page=`; a
page past the last one shows the last page. The search, kept in `?q=`, matches
the reader's name or email, the title or author, and the copy code. It has focus
when the page opens, except on a touch screen.

Keyboard: `/` focuses the search, Enter in the search receives the book when
exactly one row matches, and `↑` and `↓` move between the main buttons of a
list, here and on Hoy. Enter never acts on a list that is older than the text:
it waits for the list of that text to arrive, and the list is not clickable
until then. Typing again or a failed search cancels that Enter. After a
decision, focus goes back to the search when it has text, so the next name can
be typed over it. With no text, or on a touch screen, it goes to the list.

Which copies are offered is decided by `copyIsLendable`, defined in
[Architecture](architecture.md#shared-state); the desk does not repeat it. Dates
are shown in the `America/Lima` time zone. The queries and their plans are in
[database](database.md#loan-desk-queries).

Below the `sm` breakpoint each row stacks its decision under the text. The
buttons name the title and the reader, and the copy select names the reader, so
a screen reader can tell rows apart. An overdue loan pairs a warning icon with
its text, so state is never carried by colour alone. The colour, contrast and
motion rules are in [design](design.md).

## Favorites

`setHeart` adds or removes a row in `user_book_hearts` according to its
`hearted` argument, so pressing twice quickly cannot flip the state back. The
heart is on the title page. The saved titles are listed under **Guardados** on
`/profile`, each with its availability, which is the reason to save one.

## Mis libros

`/profile` is the reader's page. **Ahora** lists the requests that wait (_En
revisión_), the copies set aside (_Listo para recoger_, with the last day), the
books on loan with the day to return them or the days overdue, and a request
that was refused in the last 14 days with its reason. **Guardados** lists the
favorites. **Anteriores** (ended loans, and requests that were refused earlier
or not collected) is closed until opened. A
[booking of the room](calendar.md#study-groups) comes first while it is ahead. A
list with nothing in it says so and offers one next step. The account itself is
on [**Mi cuenta**](auth.md#roles).
