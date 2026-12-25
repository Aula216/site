# Calendar

The room 216 is open while a librarian is in it. The calendar says when somebody
should be there, and attendance says who is. The code is in
`src/features/calendar/`.

## Shifts

The **usual week** (`weekly_slots`) is a list of turns: a weekday, its hours and
the person who has it, or nobody. A **shift** is a turn on one date. Shifts are
computed ([`plan.ts`](../src/features/calendar/plan.ts)) and not stored. Only
what differs from the usual week has a row:

- `shift_changes` says who has a turn on one date, or that it is free.
- `closures` are days without shifts, with the reason that visitors read.

Turns apply only inside a **term** (`terms`), the _ciclo_ of San Marcos. A day
outside every term has no shifts and no opening hours. An admin enters the dates
once the university publishes them, and until then the site says no date.

A turn is never edited. Removing one ends it yesterday, and changing one is
removing it and adding another, so the weeks that passed stay as they were.

One person cannot have two turns that overlap, and different people can. A shift
is free when nobody has it, or when its person is suspended or no longer staff.
The **opening hours** of a day are the shifts that somebody has, joined where
they touch.

A librarian opens the room, takes a free shift and gives up their own, on
**Turnos** or [through Sam](bot.md). When two press **Tomar**, the first one has
the shift and the other reads that it is taken. An admin also gives a shift to
anyone, and edits the usual week, the terms, the closures and the attendance.

## Attendance

On [Hoy](borrowing.md#hoy) a librarian presses **Abrir la sala** and says until
when they stay. **Cerrar la sala** ends the stay. The room stays open until the
last one leaves.

A stay (`attendance`) that nobody ended stops counting at the hour the person
gave, so a forgotten button never leaves the sign open. An admin sees that the
departure was not marked and can correct it.

## The sign

Every reader page says whether the room is open:

- _Abierto hasta las 18:00_: somebody is there.
- _Cerrado. Abre mañana a las 10:00_: nobody is, and this is the next shift.
- _Cerrado por ahora. Horario de hoy: 10:00 a 12:00_: the shift began and nobody
  has opened. It does not promise a time.
- _Cerrado. El próximo ciclo empieza el lunes 15 de marzo_: no term is on. It
  gives no hour, since a new term rarely keeps the turns of the last one.
- _Cerrado hasta el próximo ciclo_: nobody has entered the next term.
- Nothing, when a term is on, nobody is there and no shift is ahead in it.

Public pages come from [a cache](architecture.md#the-public-page-cache), so a
page carries the next openings and the browser picks the sentence by its own
clock. No public page says who has a shift.

## Study groups

A person with a verified account can book the room on **Reservar la sala**
(`/reservar`), inside the opening hours of the next two weeks. A booking needs
no approval, and each person has one ahead at a time. The limits are in
[`slots.ts`](../src/features/groups/slots.ts).

Staff cancel a booking with a reason, which the person gets by email. A closure,
or a term that is changed or removed, cancels the bookings on the days that no
longer open. When only a shift falls free the bookings stay, because someone
else can still take it.

## Loan dates

A loan lasts the days in the [loan rules](borrowing.md#loan-rules), and is due
the next open day when the calendar has no opening on the last one
([`dates.ts`](../src/features/loans/dates.ts)). A copy set aside waits through
the open days that the rules give. Between terms a loan keeps its days and a
copy cannot be set aside: the request waits.

A loan is never due on a day when nobody can receive the book. When an admin
edits a term or adds a closure, each open loan due while the library is closed
moves to the next open day, and the log says so. A date never moves back, and a
loan that is already late stays late. A single shift that falls free moves
nothing. In a break whose end nobody has entered, a loan keeps its date until
the next term is.

The actions on terms and closures are in
[`calendar-actions.ts`](../src/features/recovery/calendar-actions.ts), since the
calendar does not know the loans.
