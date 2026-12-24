# Reports

**Reportes** (`/admin/reports`) tells an admin how the room and the loans went
over a period, and gives the rows behind it as files. Only the `report.read`
[permission](auth.md#roles) opens it, because it names each librarian.

It is three pages behind tabs: **Préstamos** (`/admin/reports`), **Asistencia**
(`/admin/reports/attendance`) and **Más pedidos** (`/admin/reports/wanted`). The
period stays when the tab changes.

Each page starts on the current month and steps by months. **Elegir fechas**
asks for any other period of up to 366 days, such as a term. The dates are in
the URL, so a report can be bookmarked. Dates that cannot be shown give the
current month.

## The room

The plan is compared with the [stays](calendar.md#attendance)
([`attendance.ts`](../src/features/reports/attendance.ts)):

- **Horario cumplido** is the time of the shifts that somebody had, and the part
  of it with anybody in the room. When a librarian covers for another without
  changing the shift, the room still counts as open.
- **Tiempo abierta en total** also counts the time outside shifts. Two people at
  once count once.
- **Turnos sin nadie** are the shifts that nobody had.
- **Por persona** gives the shifts in which each one came at some moment, and
  their time in the room.

A shift counts once it has ended. A stay under a minute is a mistake and does
not count. A person who left the team keeps the shifts from before that day, and
the later ones are nobody's.

## Loans

- **Devueltos a tiempo** is taken from the loans that were due in the period and
  whose date has passed.
- **Atrasados recuperados** is taken from the late ones among them. A book is
  recovered when it comes back within 30 days of its date. A loan still inside
  those days is counted apart, until it is known.
- **Libros más pedidos** adds the requests of a title and the loans made at the
  desk without one.

## Files

**Descargar** gives a CSV with a row for each stay or each loan made in the
period. It opens in Excel with its accents. A cell that starts like a formula
gets an apostrophe before it, since titles and names are typed by people
([`csv.ts`](../src/features/reports/csv.ts)). The file has names of readers:
keep it as you would the list itself.

## Every Monday

The [bot](bot.md#notices) sends each admin with a linked account last week's
figures and a link to its report.
