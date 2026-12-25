# Reports

**Reportes** (`/admin/reports`) tells an admin how the loans and the room went
over a period, and gives the rows behind it as files. Only the `report.read`
[permission](auth.md#roles) opens it, because it names each librarian.

Each page answers one question, and opens with the answer:

| Page                 | Address                     | Question                                        |
| -------------------- | --------------------------- | ----------------------------------------------- |
| **Movimiento**       | `/admin/reports`            | How many books went out, and how they came back |
| **Horario cumplido** | `/admin/reports/attendance` | Whether the room was open when it promised      |
| **Más pedidos**      | `/admin/reports/wanted`     | Which titles need more copies                   |

## The period

A page starts on the current month and steps by months. **Elegir fechas** asks
for any other period of up to 366 days, such as a term. The dates are in the
URL, so a report can be bookmarked, and they stay when the page changes. Dates
that cannot be shown give the current month.

The first two pages compare the period with the one before it
([`comparison.ts`](../src/features/reports/comparison.ts)). A month is compared
with the previous month, and other dates with as many days before them. While a
period lasts, only the days that have passed count on both sides, so half a
month is never set against a whole one.

## Loans

- **Préstamos** counts the loans made in the period, and the chart shows them by
  day, or by week when the period is longer than 45 days.
- **A tiempo** and the counts under it are about the loans whose date fell in
  the period and has passed. Each is in one of four: it came back on time, it
  came back late, it is still out, or it was closed as lost. The ones still out
  lead to [Por recuperar](borrowing.md#por-recuperar).

## The room

The plan is compared with the [stays](calendar.md#attendance)
([`attendance.ts`](../src/features/reports/attendance.ts)):

- **Horario cumplido** is the time of the shifts that somebody had, and the part
  of it with anybody in the room. When a librarian covers for another without
  changing the shift, the room still counts as open.
- The time the room was open also counts what is outside shifts. Two people at
  once count once.
- **Turnos sin encargado** are the shifts that nobody had. They lead to
  [Turnos fijos](calendar.md), where a turn gets its person.
- Each person has the shifts in which they came at some moment, and their time
  in the room. They are in the order of their names, because volunteers are not
  ranked.

A shift counts once it has ended. A stay under a minute is a mistake and does
not count. A person who left the team keeps the shifts from before that day, and
the later ones are nobody's.

## The titles

A title is wanted by whoever requested it, and by whoever took it at the desk
without a request. Each person counts once. A title is short of copies when more
people wanted it than it has copies in the room or on loan. A copy in repair or
lost serves nobody, so it does not count. The titles that are short come first.

## Files

**Excel** gives a CSV with a row for each stay or each loan made in the period.
It opens in Excel with its accents. A cell that starts like a formula gets an
apostrophe before it, since titles and names are typed by people
([`csv.ts`](../src/features/reports/csv.ts)). The file has names of readers:
keep it as you would the list itself.

## Every Monday

The [bot](bot.md#notices) sends each admin with a linked account last week's
figures and a link to its report.
