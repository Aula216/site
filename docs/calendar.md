# Calendar

The room 216 is open while a librarian is in it. The calendar says when somebody
should be there, and attendance says who is. The code is in
`src/features/calendar/`.

## Shifts

The **usual week** (`weekly_slots`) is a list of turns: a weekday, its hours and
the person who has it, or nobody. A **shift** is a turn on one date. Shifts are
computed ([`plan.ts`](../src/features/calendar/plan.ts)) and not stored, so no
job has to create them. Only what differs from the usual week has a row:

- `shift_changes` says who has a turn on one date, or that it is free.
- `closures` are days without shifts, with the reason that visitors read.

Turns apply only inside a **term** (`terms`), the _ciclo_ of San Marcos, because
nobody opens the room in the break. A day outside every term has no shifts and
no opening hours. Two terms never share a day. An admin enters the dates once
the university publishes them. Until then the site says no date.

A turn is never edited. Removing one ends it yesterday, and changing one is
removing it and adding another, so the weeks that passed stay as they were. A
turn that never applied is deleted.

One person cannot have two turns that overlap. Different people can, and the
week shows one under the other. A person without an account can have turns
([Accounts](auth.md#librarians-without-an-account)).

A shift whose person is suspended, or is no longer staff, is free.

The **opening hours** of a day are the shifts that somebody has, joined where
they touch. A free shift does not open the room.

## Who changes what

| Who       | Can                                                                      |
| --------- | ------------------------------------------------------------------------ |
| Librarian | Open and close the room, take a free shift, give up their own.           |
| Admin     | Also give a shift to anyone, edit the week, terms and closures, correct. |

**Turnos** (`/admin/shifts`) shows one week, chosen by `?week=`: a row for each
day, with the hours across and each shift as long as it lasts. **Turnos fijos**
draws the usual week the same way. On a phone it is a list of days. A shift
opens on a press. There a librarian presses **Tomar** or **No puedo**, and an
admin chooses the person. When two press **Tomar**, the first one has the shift
and the other reads that it is taken.

An admin has four more pages: **Turnos fijos** (`/admin/shifts/usual`) for the
usual week, **Ciclos** (`/admin/terms`), **Cierres** (`/admin/closures`) and
**Asistencia** (`/admin/attendance`), where the stays of a week are corrected.

Librarians can do the same from WhatsApp, through the [bot](bot.md).

## Attendance

On [Hoy](borrowing.md#hoy) a librarian presses **Abrir la sala** and says until
when they stay. The hour offered is the end of their shift, or two hours later
when they have none. **Cerrar la sala** ends the stay. Two librarians can be in
the room at once, and it stays open until the last one leaves.

A stay (`attendance`) that nobody ended stops counting at the hour the person
gave, so a forgotten button never leaves the sign open. An admin sees that the
departure was not marked and can correct it. `ending` records which of the three
happened: `marked`, `unmarked` or `corrected`.

## The sign

The header of every reader page says whether the room is open in a few words,
and the title, team and donors pages say it in a sentence:

- _Abierto hasta las 18:00_: somebody is there.
- _Cerrado. Abre mañana a las 10:00_: nobody is, and this is the next shift.
- _Cerrado por ahora. Horario de hoy: 10:00 a 12:00_: the shift began and nobody
  has opened. The page gives the hours and does not promise a time.
- _Cerrado. El próximo ciclo empieza el lunes 15 de marzo_: no term is on. It
  gives no hour, since a new term rarely keeps the turns of the last one.
- _Cerrado hasta el próximo ciclo_: nobody has entered the next term.
- Nothing, when a term is on, nobody is there and no shift is ahead in it.

Public pages come from [a cache](architecture.md#the-public-page-cache), so a
page carries the next openings and the browser picks the sentence by its own
clock. Every calendar change purges the cache. `/horario` shows the days of the
next two weeks that are in a term, and never a name.

## Study groups

A person with a verified account can book the room for a study group on
**Reservar la sala** (`/reservar`): 30 minutes or 1 hour, for 2 to 8 people, on
a day of the next two weeks. The page offers the times that lie inside the
opening hours and that no other group has. A booking needs no approval. Each
person has one booking ahead at a time, and cancels it there or on **Mis
libros**. The limits are in [`slots.ts`](../src/features/groups/slots.ts), and
the code is in `src/features/groups/`.

Staff see the groups of the day on `/hoy` and those of the week on **Turnos**,
with who booked. They cancel a booking with a reason, which the person gets by
email. `/horario` shows the hours that groups have, without names.

A closure, or a term that is changed or removed, cancels the bookings on the
days that no longer open, and tells each person by email. When only a shift
falls free, its bookings stay, and staff see _Sin encargado a esa hora_ beside
them, because someone else can still take the shift.

## Loan dates

A loan lasts the days in the [loan rules](borrowing.md#loan-rules). When the
calendar has no opening on the last one, it is due the next open day. A copy set
aside waits through the open days that the rules give, or through the last one
when fewer are planned. The calendar is read 120 days ahead. With no open day in
it, as between terms, a loan keeps its days and a copy cannot be set aside: the
request waits, and the copy can still be lent to a reader who comes. Before the
usual week is entered, a copy waits that many weekdays
([`dates.ts`](../src/features/loans/dates.ts)).

A loan is never due on a day when nobody can receive the book. When an admin
enters or edits a term, or adds a closure, each open loan due outside the terms
or in a closure moves to the next open day, and the log of changes says so. A
date never moves back, and a loan that was due on an open day stays late. In a
break whose end nobody has entered, a loan keeps its date until the next term
is, and the [reminders](borrowing.md#reminders) wait. The actions on terms and
closures are in
[`calendar-actions.ts`](../src/features/recovery/calendar-actions.ts), since the
calendar does not know the loans. A single shift that falls free moves nothing.
