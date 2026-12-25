# Interface design

Every screen has one purpose and one primary action. What does not serve them is
not on the screen.

The look is ink on paper. Surfaces, text and buttons have no hue, so the only
colours on a screen are the covers of the books and the state of something. A
reader sees the books first, and a volunteer sees what is late or missing.

## One frame

A person who knows one page knows where to look on the next.
[`StaffPage`](../src/components/staff/staff-page.tsx) and
[`ReaderPage`](../src/components/layout/reader-page.tsx) set the frame, and a
page never places its own title, action or toolbar.

- One column, with the title always at the same height and left edge. What helps
  beside it goes in the panel at the left of a staff page or the aside at the
  right of a reader page. Only the catalogue and the book page are wider.
- The order is title, one sentence that says what the page is for, toolbar,
  content.
- The action of the page is a `primary` button at the right of the title, on
  phones too. A link to another page is not an action.
- The toolbar holds what changes the view: tabs, then a search or the arrows of
  a week or a month. A search or a filter applies by itself.
- A list is open rows, with no box and no rule between them. What a person
  compares between rows has a column of its own, which goes under the name on a
  phone.
- A row that leads somewhere opens as a whole and ends in a chevron. A row with
  actions has buttons at its right end, and only the usual next step has a
  border.
- A form that adds or changes one thing opens in a `Dialog`. Its buttons are at
  the bottom right (`FormActions`), and the one that saves is the last. The
  cross closes it, with no second button for that.
- A report opens with its answer as one sentence with a number, compared with
  the period before.

The donors, team and _Cómo funciona_ pages tell a story. They open with a `Hero`
and go on in `Chapter`s. No other page uses either.

## Tokens

[`globals.css`](../src/app/globals.css) is the only file that holds a colour, a
font, a size, a shadow or a curve. It clears Tailwind's defaults, so a class it
does not define does not exist. Components name a role (`bg-surface`,
`text-muted-foreground`, `shadow-raised`) and never a value. The lint rule in
[`lint/design-tokens.js`](../lint/design-tokens.js) refuses a raw value. It
allows an arbitrary value that reads a variable (`w-[var(--x)]`) and the track
sizes of a grid template, since a column width is layout.

- **Type.** Geist, and Geist Mono for what is read letter by letter: codes, the
  ISBN and keycaps. Two weights. Text and controls grow on a touch screen: a
  finger needs 44px, and iOS Safari zooms into a field with text under 16px.
  Counts use `tabular-nums`.
- **Colour.** Green, amber and red mark a state and never decorate. Each comes
  with an icon or a word. Every text pair passes WCAG AA in both themes: check
  it again when you change either token.
- **Cloth.** One colour binds the footer and every book without a photo. It is
  the same in both themes, because a book is the same object in both.
- **Elevation.** What lies on the page has a hairline (`shadow-raised`). Only a
  toast or a dialog casts a shadow.
- **Focus.** A two-pixel outline in `foreground` on every focusable element. The
  first field of a page with one task has focus when it opens (`LandingInput`),
  except on a touch screen, where the keyboard would cover the page.
- **Press.** A touch has no hover, so everything that can be pressed answers the
  press.

### Motion

Motion confirms a response and never decorates. `prefers-reduced-motion` turns
it off.

A cover pressed on a shelf travels to its place on the book page, which shows
that it is the same book. The loading screen of the book already draws that
cover (`rememberPressed`), so it leaves at the press. For this reason
`src/app/(site)` has no `loading.tsx`: it would replace the shelf before the
cover could leave. No other navigation moves.

## Patterns

- State lives in the URL: search, filters, page and dates. Back, reload and a
  shared link return to the same screen.
- Typing searches after a short pause, with the previous results dimmed until
  the new ones arrive. A first load shows a skeleton in the shape of the page.
- A decision with a safe reverse asks nothing and shows a toast with _Deshacer_.
  One that cannot be reversed asks first.
- An empty list says why and offers one next step.
- An error stays next to what failed, as a `FormError`, and keeps what the
  person typed. A toast confirms what happened.
- A state is a badge with the next step in a sentence. A loan that is on time
  has no badge, and a shelf marks only the titles that are out.

Look in [`src/components/ui`](../src/components/ui) for a component before you
write a style.

## Words

A text sounds like a volunteer talking at the desk: _tú_ for the reader, _we_
for the library, short and literal. The room is _El 216_, never _La 216_. Each
thing has one name on every page:

| Thing                       | Name                          | Never                       |
| --------------------------- | ----------------------------- | --------------------------- |
| Asking for a book           | _pedido_                      | _solicitud_                 |
| A copy nobody can find      | _perdido_                     | _extraviado_                |
| A phone or a computer       | _dispositivo_                 | _equipo_, which is the team |
| Going in and out of account | _iniciar_ and _cerrar sesión_ | _salir de la cuenta_        |
| Adding something            | _agregar_                     | _añadir_                    |

## Donors and team

- The donors page thanks people and does not rank them: all names have one size.
  Each donor has an element of the periodic table whose number is the count of
  their copies ([`elements.ts`](../src/features/donors/elements.ts)). It gives
  no total of donated books, since most were given before anybody wrote down who
  gave them.
- The page of a donor holds a person's name, so search engines are asked to
  leave it out.
- The team page shows a first name and an initial, and never who is in the room
  at what hour. Each volunteer can take themselves off in Mi cuenta, and a
  suspended person is not shown.
- Nobody guesses how a volunteer looks. Until they build a figure, they are a
  reader behind a book. No choice in the builder is labelled for women or men.

A figure is a stack of WebP pictures of 406 by 560 pixels in `public/figures/`
that share a scale and a ground line. Their names come from the choices in
[`schema/figure.ts`](../src/lib/db/schema/figure.ts), and
[`figure.ts`](../src/features/team/figure.ts) orders them from back to front.
Clothes keep to navy, cream, grey, camel and ink.

## Admin

[`nav.ts`](../src/components/staff/nav.ts) lists the pages of the staff in seven
areas, and a role sees those it may open. To add a page, add it there: its name
is the same in the navigation and in its title. On a computer the areas are a
rail and the pages a panel. On a phone they are a bar at the bottom and tabs.

_Mi cuenta_ and _Mis libros_ have one address for everyone. The layout of
[`src/app/(own)/`](<../src/app/(own)>) gives the staff the panel and a reader
the site.

On paper the navigation goes away. An element with `data-sheet`, such as the
[labels](catalogue.md#labels), takes the title and the margins too.

## Guide

[`src/features/guide/`](../src/features/guide) teaches a librarian the work: a
welcome on the first visit to _Hoy_, a list of first steps that the site marks
from its own data, and a page for each job (`/guia`).

The practice is the real interface. The desk and the room take their actions
from `DeskActions` and `RoomActions`, and the guide gives them actions that
change a desk in memory. A change to the real component changes the practice
too, and nothing in it reaches the database.

To add a page, write `pages/{slug}.mdx` and add it to
[`pages.ts`](../src/features/guide/pages.ts) and `contents.ts`; a test compares
the three. In the text:

- Start with the steps, then a practice, then the cases (`Cases`, `Case`): what
  can happen and what to do.
- Name a button with its exact words, in bold.
- Never write a number that an admin can change. `LoanDays` and `HoldDays` read
  the loan rules.
- The repository is public. Leave out keys, phone numbers and names.

## Emails

An email looks like a page of the site in the light theme, with at most one
button, and carries the same words as plain text. The templates are
[MJML](https://documentation.mjml.io) in [`src/lib/emails/`](../src/lib/emails):
`code.mjml` prints a code, `notice.mjml` says what changed in an account, and
`loan.mjml` is about one book.

`renderEmail` replaces `{{name}}` with the escaped value, and keeps a
`{{#name}}…{{/name}}` block only when there is a value (`{{^name}}` when there
is none).

Run `bun run emails` after you edit a `.mjml` file and commit the `templates.ts`
it writes; a test fails when they differ. The templates repeat the colours of
`globals.css` as hex, because mail clients read neither variables nor OKLCH.
