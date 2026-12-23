# Borrowing

A reader asks for a title on the site, or walks in and takes a book at the door.
Asking and holding a book are two things, so they are two tables. A **request**
(`requests`) is a wish for a title. A **loan** (`loans`) is one physical copy in
the hands of one person. A loan may answer a request or have none. Copies and
their states are described in [catalogue](catalogue.md).

## Flow

1. A signed-in reader with a verified email opens a title with a lendable copy
   and presses **Solicitar préstamo**, optionally with a note. The request is
   `waiting`. Staff see **Editar libro** on the title instead.
2. A librarian takes the copy off the shelf and presses **Apartar** on
   [Hoy](#hoy). The request becomes `set_aside`: the copy waits for that reader
   through the next two open days and counts as taken for everyone else.
   **Rechazar** needs a reason of 1 to 300 characters, which the reader sees.
3. The reader comes for the book and the librarian presses **Entregar**, or
   lends the copy by its code. The request becomes `collected` and the loan
   starts. When nobody comes, the request is `expired` and the copy is free
   again. Nothing has to run for that: a copy is held only while its date is
   ahead, and the next request or set-aside marks the late rows.
4. The loan is due at the end of the 14th day in Lima, or of the next day the
   library opens, so a book brought back on its last day is never late. The
   [calendar](calendar.md#loan-dates) has the exact rules.
5. The copy comes back and a librarian presses **Recibir**. The loan ends with
   the outcome `returned` and stays as history. **Deshacer** reopens it unless
   the copy has gone to someone else since.

A person who has an overdue book can neither ask for another nor be lent one,
and neither can a suspended person.

The actions are in
[`features/loans/actions.ts`](../src/features/loans/actions.ts). Each change is
one guarded batch, so two librarians cannot lend the same copy. The one who
loses the race reads why: who has the copy, or who it waits for. The conditions
and the indexes behind them are in [Architecture](architecture.md#shared-state).

## Hoy

`/hoy` is the first page of staff, made for a phone at the door. The header
shows how many requests wait. It has three parts.

The first card [opens and closes the room](calendar.md#attendance) and shows who
is there and the shifts left today.

The second lends and receives with the book in hand:

- **Prestar** takes the code on the spine and the person, found by name or
  email. **Persona nueva** registers someone with a name and an email. That
  account has no password until the person makes one through
  [password reset](auth.md#password-reset). A copy set aside for someone else is
  refused. An open request of that person for the title is closed by the loan.
- **Recibir** takes the code only. When another reader waits for the title, the
  confirmation says so.

The lists show what the day asks for, and an empty one is not shown:

- **Por preparar**: waiting requests, oldest first, with the copy to fetch (the
  lowest-numbered lendable one, with its code, volume and place). A choice
  appears only when the title has more than one lendable copy. A title with none
  says _Sin ejemplares libres_ and offers only **Rechazar**.
- **Para recoger**: copies set aside, the first to be freed on top.
- **Vencen hoy**: loans due today.

## Loan desk

`/admin/loans`, **Préstamos** in the header, lists every copy that is out by due
date, so the overdue ones come first. An overdue loan says how many days late it
is in words, with the reader's email as a link. The page shows 25 rows, chosen
by `?page=`; a page past the last one shows the last page. The search, kept in
`?q=`, matches the reader's name or email, the title or author, and the copy
code. It has focus when the page opens, except on a touch screen.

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

`/profile` is the reader's page. **Ahora** lists the requests that wait
(_Esperando respuesta_), the copies set aside (_Listo para recoger_, with the
last day), the books on loan with the day to return them or the days overdue,
and a request that was refused in the last 14 days with its reason.
**Guardados** lists the favorites. **Anteriores** (ended loans, and requests
that were refused earlier or not collected) and **Cuenta** (the name, the only
field a reader can edit) are closed until opened. A list with nothing in it says
so and offers one next step.
