# Reports

**Reportes** (`/admin/reports`) tells an admin how the loans and the room went
over a period. Only the `report.read` [permission](auth.md#permissions) opens
it, because it names each librarian. Each page answers one question:

| Page                 | Address                     | Question                                        |
| -------------------- | --------------------------- | ----------------------------------------------- |
| **Movimiento**       | `/admin/reports`            | How many books went out, and how they came back |
| **Horario cumplido** | `/admin/reports/attendance` | Whether the room was open when it promised      |
| **Más pedidos**      | `/admin/reports/wanted`     | Which titles need more copies                   |

[Sam](bot.md#notices) sends last week's figures to each admin every Monday.

## What each figure counts

- A month is compared with the month before, and other dates with as many days
  before them. While a period lasts, only the days that have passed count on
  both sides ([`comparison.ts`](../src/features/reports/comparison.ts)).
- **A tiempo** is about the loans whose date fell in the period and has passed.
- **Horario cumplido** is the part of the shifts that somebody had with anybody
  in the room, so a librarian who covers for another counts
  ([`attendance.ts`](../src/features/reports/attendance.ts)). The time the room
  was open also counts what is outside shifts, and two people at once count
  once.
- A shift counts once it has ended. A stay under a minute is a mistake and does
  not count. A person who left the team keeps the shifts from before that day.
- People are in the order of their names, because volunteers are not ranked.
- A title is wanted by each person who requested it or took it at the desk. It
  is short when more people wanted it than it has copies in the room or on loan.

## Files

**Excel** gives a CSV with a row for each stay or each loan of the period. A
cell that starts like a formula gets an apostrophe before it, since titles and
names are typed by people ([`csv.ts`](../src/features/reports/csv.ts)). The file
has names of readers: keep it as you would the list itself.
