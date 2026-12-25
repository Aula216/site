# Borrowing

A reader asks for a title on the site, or walks in and takes a book at the door.
Asking and holding a book are two things, so they are two tables. A **request**
(`requests`) is a wish for a title. A **loan** (`loans`) is one copy in the
hands of one person. A loan may answer a request or have none.

## Flow

1. A reader with a verified email presses **Pedir prestado** on a title with a
   [lendable copy](catalogue.md#loans). The request is `waiting`.
2. A librarian takes the copy off the shelf and presses **Apartar**. The request
   is `set_aside`, and the copy waits for that reader through the next open
   days. **Rechazar** needs a reason, which the reader sees. The reader gets
   either answer by email, and it stands when the mail fails.
3. The reader comes and the librarian presses **Entregar**, or lends the copy by
   its code. The request is `collected` and the loan starts. When nobody comes
   the copy is free again and the request is `expired`.
4. The loan is due at the end of its last day in Lima, or of the
   [next open day](calendar.md#loan-dates).
5. A librarian presses **Recibir**. The loan ends as `returned`. **Deshacer**
   reopens it unless the copy has gone to someone else since.

A person who has an overdue book can neither ask for another nor be lent one,
and neither can a suspended person. When two librarians lend the same copy, one
gets it and the other reads who has it. The conditions of each change are in
[Architecture](architecture.md#shared-state).

## Loan rules

An admin sets three rules in **Reglas de préstamo** (`/admin/loan-rules`):

| Rule                   | Values      | At first |
| ---------------------- | ----------- | -------- |
| Days of a loan         | 0 to 60     | 14       |
| Renewal                | Once, never | Once     |
| Open days a copy waits | 1 to 14     | 2        |

A loan of 0 days is due the day it is lent and has no renewal. A change moves no
date already given. Every text on the site that explains loans reads the rules.

A reader renews once per loan, on `/profile`. The loan gets the days of a new
one counted from its due date, so renewing early loses nothing. It is refused
once the loan is overdue, and while the readers who wait for the title outnumber
its lendable copies.

## Hoy

`/hoy` is the first page of staff, made for a phone in one hand and a book in
the other. It has the [room](calendar.md#attendance), the search, and the work
of the day: requests to prepare, copies to hand over, loans due today and
shifts. An empty list is not shown.

One search lends and receives. It opens over any other page of staff with Ctrl K
or **Prestar**. It finds a copy by its code, its title, its author, the person
who has it, or the [QR on the book](catalogue.md#labels). It never asks for a
task, because the state of the copy decides what it offers: **Prestar**,
**Entregar** or **Recibir**. Enter does it, so a scanner that types a code and
Enter needs no other key.

**Persona nueva** registers someone at the door with a name and an email. They
take the account over with a [password reset](auth.md#password-reset).

**Préstamos** (`/admin/loans`) lists every copy that is out by due date. Enter
in its search receives the book when one row matches. It waits for the list of
the text on screen, so it never acts on an older one.

## Reminders

The site writes to the reader about each due date up to three times, by email
and, to those who linked it, by [WhatsApp](bot.md#notices):

| Kind           | When                                       |
| -------------- | ------------------------------------------ |
| `due_soon`     | From two days before, through the due day. |
| `overdue`      | From the day after.                        |
| `overdue_week` | From the seventh day after.                |

[`reminders.ts`](../src/features/recovery/reminders.ts) decides them for both. A
loan made today waits for tomorrow, and in the break between
[terms](calendar.md#loan-dates) nothing is sent until two days before the next
one.

A cron sends the emails every hour from 09:00 to 18:00 in Lima, 50 at a time.
Each is a row in `reminders`, keyed by loan, due date and kind, so an hour that
runs twice sends nothing twice. An address that refuses five times is left to
the librarians.

## Por recuperar

`/admin/recovery` lists the overdue loans, and each one opens its case: the
loan, the emails the site sent and what the librarians noted.

- **Anotar contacto** saves how the librarian reached the reader and what they
  answered. The first person to write has the case, and **Tomar el caso**
  changes that. Only staff see it.
- **Decidir**, for an admin, gives more time or closes the loan as `lost` (the
  reader lost it) or `written_off` (it could not be recovered). Closing marks
  the copy `missing` and lets the reader borrow again.

**Perdidos** (`/admin/missing`) lists the missing copies with the last person
who had them. **Apareció** makes one `present` again.

## Revisión

`/admin/check` is the check of the shelves. One is open at a time, everyone on
staff works on the same one, and it can take several days.

In a bay, **Escanear** keeps the camera open and reads many
[labels](catalogue.md#labels) in one pass. If the connection fails, the codes
wait in the open page until **Reintentar**. **Avisos** lists what does not
match: a book of another place, one on loan or set aside, or an unknown code.
**Ya no hay más** marks the books that were not seen as `missing`, after a
dialog that names them. Reading one later makes it `present` again. Books on
loan, set aside or in repair are not expected on the shelf.

**Terminar** closes the check. The bays nobody visited stay as they were.
