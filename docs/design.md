# Interface design

Every screen has one purpose and one primary action. The catalogue answers "is
it available". The book page answers it for one title and offers the request.
"Mis libros" shows what the reader has and what they saved. "Hoy" lends and
receives at the door and lists what the day asks for. The loans desk finds any
book that is out. "Por recuperar" follows the late ones. "Reportes" shows an
admin how a period went. Intake registers a book. The donors page thanks the
people who gave books and asks for the next one, and the team page thanks the
volunteers. What serves none of these is not on the screen.

The look is ink on paper. Surfaces, text and buttons have no hue, so the only
colours on a screen are the covers of the books and the state of something. A
reader sees the books first, and a volunteer sees what is late or missing.

## One frame

Pages differ in what they say, not in where things are. A person who knows one
page knows where to look on the next.

- Every page has one column of content, with the title at the same height and
  the same left edge. What helps beside it has a place of its own: the panel at
  the left of a staff page, and the aside at the right of a reader page. Only
  the catalogue and the book page are wider, because covers need the room.
- The order is fixed: title, one sentence that says what the page is for, the
  toolbar, the content.
- The action of the page is a `primary` button at the right of the title, on
  phones too. A page whose only action would be a link to another page has none,
  since the navigation already holds it. A report is opened to be read, so the
  button for its file is `secondary`.
- The toolbar holds what changes the view: tabs first, then a search or the
  arrows of a week or a month. A search or a filter applies by itself, with no
  button.
- What a page lists is open rows, with no box around them and no rule between. A
  row of books starts with the cover. The name comes next with its details under
  it, and what a person compares between rows, such as a date or a count, has a
  column of its own. On a phone that column goes under the name.
- A row that leads to a page or a dialog opens as a whole and ends in a chevron.
  A row with an action has a bordered button at the right end instead. With more
  actions, only the usual next step has a border.
- A form that adds or changes one thing opens in a `Dialog`, so the list stays
  the page. A form that is the page lies open on it.
- The buttons of a form or a dialog are at the bottom right (`FormActions`), and
  the one that saves is the last. A dialog closes with its cross and has no
  second button for it.
- An empty list leaves a sentence in its place.
- A report opens with its answer as one large sentence with a number, compared
  with the period before. A chart or a section under it says what it found in
  its title. What needs a person has a colour and leads to where it is solved.

[`StaffPage`](../src/components/staff/staff-page.tsx) and
[`ReaderPage`](../src/components/layout/reader-page.tsx) set this frame. A page
does not place its own title, action or toolbar.

The donors, team and _Cómo funciona_ pages tell a story instead of listing
something. They open with a `Hero`, whose title has the display size, and go on
in `Chapter`s. No other page uses either.

## Tokens

[`globals.css`](../src/app/globals.css) is the only file that holds a colour, a
font, a size, a shadow or a curve, and the values are read there and not here.
It clears Tailwind's default palette, type sizes, weights, radii, shadows,
easings and container widths, so a class that the file does not define does not
exist. Components name a role (`bg-surface`, `text-muted-foreground`,
`shadow-raised`) and never a value.

The lint step enforces this with the `design-tokens/no-raw-values` rule
([`lint/design-tokens.js`](../lint/design-tokens.js)). It reports a string or a
style key in any linted file that holds a colour literal (hex, `rgb()`,
`oklch()` and the rest), a `font-family`, a `box-shadow`, an arbitrary pixel
value, or an arbitrary size, type, radius or curve such as `text-[1.125rem]`. An
arbitrary value may read a variable (`w-[var(--x)]`), and a `grid-cols-[…]` or
`grid-rows-[…]` template may name its track sizes, because a column width is
layout and not a token. The rule reads TypeScript and TSX; the `mdx` pages hold
prose only and are not linted.

### Type

Geist for everything, and Geist Mono for what is read letter by letter: book and
copy codes, the ISBN and keycaps. [`layout.tsx`](../src/app/layout.tsx) loads
them with `next/font/google`, so the files are self-hosted and the swap from the
fallback moves no text.

- One family, because the frame already separates a title from its content. Size
  and weight do the rest.
- Two weights. The heavier one is lighter than a usual bold: it separates a name
  from its details without shouting.
- Small sizes on a computer, because the staff pages are lists read many times a
  day. On a touch screen the text and the controls grow, since a finger needs
  44px and iOS Safari zooms into a field whose text is under 16px.

Headings balance their lines and paragraphs avoid a lone last word. The title on
a generated cover hyphenates under `lang="es"`, because it is set in a narrow
column. Counts and figures use `tabular-nums`, so they line up.

### Colour

The neutrals have no hue. Fills and hairlines are ink with an alpha, so they
look the same on the page and on a card. The main action is solid ink, and turns
to solid paper in the dark theme. A link is ink with an underline.

Green, amber and red mark a state and never decorate: badges, field errors, the
danger button and error toasts. Each comes with an icon or a word, so colour is
never the only cue. Dark mode follows `prefers-color-scheme`, and its surfaces
get lighter as they rise.

Every text pair must pass WCAG AA in both themes. Check the pair again when you
change either of its tokens.

#### Bookcloth

The library has one cloth (`cloth`, with `cloth-shade` and `cloth-ink`). It is
the binding of a book without a photo
([`cloth.ts`](../src/components/catalogue/cloth.ts)) and of the footer, so the
photos of the covers bring the colour. A book is the same object in either
theme, so the cloth does not change with it.

### Space, shape and elevation

- Spacing is Tailwind's 4px unit. Reading text is held to `max-w-measure`.
- Three radii: `sm` for what sits inside a control or a row (badges, covers,
  keycaps), `md` for controls and `lg` for cards, panels and dialogs. `full` is
  for dots and counts.
- What lies on the page has a hairline and no shadow (`shadow-raised`). Only
  what floats over it, a toast or a dialog, casts one.
- Buttons and fields share a height, so a toolbar lines up. A row's link
  stretches over the whole row, so the row is the target. The `pointer-fine:`
  variant shows hints that only make sense with a keyboard.
- Focus is a two-pixel outline in `foreground`, two pixels outside every
  focusable element. A row's link draws it inside the row.
- The first field of a page with one task has focus when the page opens
  (`LandingInput`). On a touch screen it does not, because the keyboard would
  cover the page. A field that a tap opens has focus everywhere.
- A touch has no hover, so everything that can be pressed answers the press: a
  button or a row changes its fill, and any other link fades. The grey flash of
  the browser is off.

### Motion

Motion confirms a response and never decorates, so nothing moves on its own
except a skeleton. The curve starts fast and settles, which reads as a reply to
a touch. `prefers-reduced-motion` turns every animation and transition off.

A cover pressed on a shelf travels to its place on the book page with a view
transition, which shows that it is the same book. The loading screen of the book
already draws that cover and title (`rememberPressed`), so the cover leaves at
the press and not when the server answers. `src/app/(site)` has no `loading.tsx`
of its own: that screen would replace the shelf before the cover could leave it.
No other navigation moves. A transition on the whole page would slide it by the
scroll distance, since the links in the footer are pressed at the bottom and the
next page opens at the top.

Results dim a moment after a search starts, so a fast answer never flickers.

## Primitives

[`src/components/ui`](../src/components/ui) holds what screens are built from:

- `Button` and `buttonVariants`: `primary` (one per screen), `secondary`
  (bordered), `quiet` (no edge until hover) and `danger`; text or `icon` shape;
  also applied to links. A disabled button is half opacity and ignores the
  pointer, so it shows no hover state.
- `Field`, `Input`, `Select` and `Textarea`, with the label above and the hint
  or error under the field. An invalid field turns its edge `destructive`, and
  its message starts with an alert icon, so the cue is not colour alone.
- `PasswordField`, a `Field` with a button that shows what was typed, so no form
  asks for a password twice. `CodeField`, for the six digits of an email.
- `FormActions`, the row of buttons that ends a form.
- `FormError`, a destructive-tint sentence with an alert icon for a refusal that
  belongs to a whole form, such as a wrong email and password. A refusal of one
  field goes through `Field`.
- `Tabs` and `Segmented`, a choice between views of the same page. `Tabs` are
  links to pages, and `Segmented` is a fieldset of native radios, so it is one
  tab stop and the arrow keys move and select. They look the same because they
  share `segment.ts`.
- `Disclosure`, a `details` whose summary is as tall as a control, with a
  chevron and an optional count, for detail few readers need. It opens in place
  and needs no script. Every folded section uses it.
- `Dialog`, a short task over the page it changes, with a title and a close
  button. On a phone it rises from the bottom edge, near the thumb.
- `ScanButton`, which opens the camera in a `Dialog` to read one code, and
  `QrScanner`, the camera on its own for reading many. `signalScan` answers each
  code with a tone and a vibration, one for fine and two for a book that needs a
  look, so nobody has to watch the screen.
- `Badge`, a soft-tinted label in `neutral`, `accent`, `success`, `warning` or
  `destructive`, with an icon before the word.
- `CardList` and `CardRow`, a list of open rows, and `ItemRow`, the row most
  lists need: a title, a detail, a `fact` in its own column and actions.
  `rowLink`, the props that make one link or button cover its whole row so the
  row is one target without nesting other controls in a link.
- `Card`, a surface with a hairline, for the few things that are one object on
  the page, such as the results of a picker.
- `Skeleton`, a pulsing block for a loading layout.
- `Empty`, a title, one sentence and at most one action. When it is the whole
  page, as for an error or a missing page, its title is the `h1`.
- `Page`, the column of a page, with `PageTitle` and `SectionTitle` for the
  headings in it.
- `BackLink`, the arrow link above a title that leads one level up.
- `Pager`, the previous and next links under a list of pages.
- `Hero` and `Chapter`, the opening and the parts of a page that tells a story,
  and `Steps`, a numbered list of what to do in order.
- `ShareButton`, which opens the share sheet of a phone and copies the address
  where there is none.
- `Kbd`, a keycap for a shortcut hint. It is hidden on touch screens.
- `AlertDialog`, over Radix.
- `toast`, a function that confirms what happened, with at most one action such
  as an undo. One toast shows at a time and a newer one replaces it.
- `LandingInput`, an `Input` for the first field of a page with one task.
- `SearchBox`, the search field of every page: `/` puts the cursor in it and a
  button clears it. `UrlSearch` is the one that keeps its text in the URL.
- `ImageDropzone`, the file chooser of the cover manager. It takes files of up
  to 25 MB, since a photo is made smaller before it is sent.

[`Availability`](../src/components/catalogue/availability.tsx) gives a title's
state in a list, as a badge: _Disponible_ or _2 de 3 disponibles_ (success,
check), _No disponible_ (warning, clock) or _Sin ejemplares_ (neutral, dash).
The [book page](#book-page) says it in the same words. On a shelf only a title
that is out is marked, in words, so the exceptions stand out.

[`BookCover`](../src/components/catalogue/book-cover.tsx) keeps a fixed 2:3
ratio (`aspect-cover`). A stored image has a faint line inside its edge
(`photo-edge`), so a white cover keeps its shape. Without one it draws a binding
in the library's cloth: a groove beside the spine, the title, the author and the
spine code on a label. As a small thumbnail it shows only the title's first
letter.

## Patterns

- State lives in the URL. Search, category, availability and the desk's query
  and page are search parameters, so back, reload and a shared link return to
  the same screen.
- Typing searches after a short pause. The previous results stay on screen,
  dimmed, until the new ones arrive. The first load of a page shows a skeleton
  in the shape of what is coming.
- A decision with a safe reverse has no confirmation. Returning a loan shows a
  toast with _Deshacer_ for eight seconds. Deleting a book or a copy, which
  cannot be reversed, asks first.
- Detail that few readers need sits one step away: the note on a request behind
  _Agregar una nota_, past loans.
- An empty list says why and offers the next step, never more than one.
- Errors stay next to the thing that failed. A toast confirms what happened. A
  refused name, reason, book, copy, donor, location, photo, role or return shows
  as a `FormError` under its field or above its button, in the row it belongs
  to, and what the person typed stays in place. The one exception is the undo of
  a return, whose row is already gone. A page that fails to load shows an
  `Empty` with _Reintentar_.
- A request or loan shows its state as a badge with the sentence for the next
  step under it: _En revisión_ (warning, clock), _Listo para recoger_ (success,
  check), _No aprobado_ and a loan's days overdue (destructive, X or alert). A
  loan that is on time has no badge, only the day to return it.

## Catalogue

The page opens on the search. The header already names the library and the list
marks the open subject, so the title is only for screen readers. Then comes the
shelf: two covers in a row on a phone and more as the page widens. On a computer
a list of subjects stands beside the shelf, each with its number of titles, and
the open subject shows its divisions. On a narrower screen a select does the
same job, because the list would push the shelf off the screen. Staff also see
the spine code under each title.

## Book page

A reader comes to know whether they can take the book, so one card answers that
and nothing else does: its state, its place or the day it returns, the one
action and the sign of the room. What the book is stands apart from it.

- On a computer there are three columns: the cover, then the title with the
  facts under it, then the card.
- On a phone the cover is beside the title, the card comes next and the facts
  last.
- Saving and editing are tools for the whole page. They sit at the end of the
  line of the back link.
- The facts are lines of a name and a value, and a missing one is left out. Most
  titles have one copy, so its facts are those of the title. Several copies are
  a list of their own.

Under the book, _Más de_ and the category name show six other titles of the same
category as covers: those with a photo first, then the ones that follow on the
shelf. A reader whose title is lent, or is not quite the one they need, moves on
without going back to the search. They load after the book, so they never delay
it.

## Donors page

A person who might give a book lands on `/donors` to see whether giving is worth
it, and a donor lands there to find their name.

1. The title says that the library was made with donated books. It gives no
   number, since most were given before anybody wrote down who gave them. Under
   it are the invitation to give one and its button.
2. The donated books lie on a table seen from the front and above
   ([`gift-table.tsx`](../src/features/donors/components/gift-table.tsx)). One
   camera looks at the whole table, so every book has its thickness, its spine
   and its shadow on the same side. Those with a photo of their cover go first,
   and the donors are mixed, so nobody owns a stretch. Each book leads to its
   title. One place is empty, for the reader's own book, and leads to how to
   give.
3. Three steps say how to give, with the sign that says when the room is open.
   There is no form: a donor row holds no contact data, so the book comes first.
4. The donors come last, grouped by element, under how many of the books have a
   known donor. After them it says what to do if a name is missing.

Each donor has an element of the periodic table as a badge
([`elements.ts`](../src/features/donors/elements.ts)). Its atomic number is the
number of copies they gave, so one more book always earns the next one. All the
names have the same size, because the page thanks people and does not rank them.

`/donors/<id>` is the page a donor can share: the badge, the line they left, how
often their books were borrowed, and the covers of the books, which lead to each
title. The page of a donated book names its donor and links back. Search engines
are asked to leave a donor page out, since it holds a person's name.

With no donor the table has only its empty place, and the list is absent.

## Team page

`/team` honours the volunteers who open the room, so it starts with them. Each
is a drawn person who stands over their name. The last place is an outline and
leads to how to join, like the empty place on the table of the donors. Then a
week of classes is drawn with the timeline of the panel. Turns that touch are
one block, with its hours and the number of turns and without names, since who
is in the room at what hour is not for everyone. After it, a short story says
why the room is open to everyone and who has been in charge of it, as a line
with one person for each year. Only the last one has the key, because the others
gave it back
([`room-story.tsx`](../src/features/team/components/room-story.tsx)). Their
names are in the code, because most have no account. Last comes how to join.

Whoever has, or had, a turn appears with their first name and the initial of
their surname. An account that never opens the room, such as the automatic one,
stays out until its owner fills in the profile. In Mi cuenta each person can add
a line and the year they started, build their figure, or take themselves off.
Who left the team stays under _También fueron parte_, and a suspended person is
not shown. The page has to read well with no name and with no usual week, so
each part is absent when it is empty.

Nobody guesses how a volunteer looks. Until a person builds a figure, they
appear as a reader in a hat behind an open book. In Mi cuenta they build one
([`figure-builder.tsx`](../src/features/team/components/figure-builder.tsx)):
skin, hair, face, clothes and pose. Every choice goes with every other, none is
labelled for women or men, and the builder opens with a random figure.

A figure is a stack of WebP pictures of 406 by 560 pixels in `public/figures/`,
which share a scale and a ground line. Their names come from the choices in
[`schema/figure.ts`](../src/lib/db/schema/figure.ts), and
[`figure.ts`](../src/features/team/figure.ts) orders them from back to front.
Clothes keep to navy, cream, grey, camel and ink.

The figures notice the visitor and are still the rest of the time
([`moving-figure.tsx`](../src/features/team/components/moving-figure.tsx)). Each
looks up once on coming into view, and again under the mouse or on a tap. A
reader looks over the book, which still covers half of the face. A built figure
tilts the head and blinks, and waves if that is its pose. The steps of a reader
lie side by side in one picture in `public/figures/moving/`, four times as heavy
as the still one, so it is fetched after the page has loaded and only for who is
on the screen. With reduced motion nobody moves on arrival. In the builder the
figures are always still.

People call the room _El 216_, so every text does too, never _La 216_.

## Words

A text sounds like a volunteer talking at the desk: _tú_ for the reader, _we_
for the library, short and literal. Each thing has one name on every page:

| Thing                       | Name                          | Never                       |
| --------------------------- | ----------------------------- | --------------------------- |
| Asking for a book           | _pedido_                      | _solicitud_                 |
| A copy nobody can find      | _perdido_                     | _extraviado_                |
| A phone or a computer       | _dispositivo_                 | _equipo_, which is the team |
| Going in and out of account | _iniciar_ and _cerrar sesión_ | _salir de la cuenta_        |
| Adding something            | _agregar_                     | _añadir_                    |

## Header

The brand reads _Biblioteca 216_, with the number as the label of a spine. The
staff pages show the label alone. Beside the brand, and under it on a phone, are
a few words about the room: _Abre mañana a las 10:00_. They lead to `/horario`,
so the menu has no other link to it. The page of a book, the team page and the
donors page keep [the whole sentence](calendar.md#the-sign) at the step that
sends a person to the room.

## Footer

The footer is the back cover of the library, bound in `cloth` in both themes,
and every reader page ends on the same one. It says first who keeps the library
and what makes it grow, with its one button: _Dona un libro_. Beside it are four
links in two columns, and below them the legal pages in the same two. The number
of the room is stamped into the cloth behind them (`text-mark` in
`cloth-shade`). It rises over the lower edge like something on the horizon: its
top is always whole, its foot is cut, and it takes no height. The footer has to
stay low, because some pages hold only a few lines: a new link replaces one, or
goes elsewhere.

## Admin

The staff pages have a shell of their own
([`src/components/staff/`](../src/components/staff)), apart from the readers'
header and footer. Each page does one job, and its name is the same in the
navigation and in its title.

- [`nav.ts`](../src/components/staff/nav.ts) groups the pages into seven areas:
  _Hoy_, _Préstamos_, _Turnos_, _Catálogo_, _Reportes_, _Gestión_ and _Guía_. A
  role sees the areas where it may open a page.
- From the `lg` breakpoint there are three levels, from left to right. The rail
  shows each area as an icon, with its name in a tooltip and a dot when
  something waits in it. The panel starts with _Prestar o recibir_, then lists
  the pages of the open area by icon and name, and below them what a page keeps
  in view: the room on _Hoy_, your next shifts on _Turnos_, or the other late
  loans beside the open one. The page comes last.
- The initials at the foot of the rail open the menu of the person: their
  account, their books, the readers' site and the way out.
- Below it, a bar at the bottom holds _Hoy_, _Préstamos_, _Turnos_, the button
  that lends or receives, and _Menú_ (`/admin`), an index of all the pages. The
  pages of the open area are tabs at the top.

_Mi cuenta_ and _Mis libros_ have one address for everyone. The staff see them
inside the panel and a reader inside the site, because the layout of
[`src/app/(own)/`](<../src/app/(own)>) picks the shell by permission.

On paper the theme is the light one and the navigation goes away. An element
with `data-sheet`, such as the [labels](catalogue.md#labels), takes the title
and the margins too. It uses the `paper` colours, which are the same in both
themes.

Hoy is built for a phone in one hand and a book in the other. The room comes
first: whether it is open, and the button that changes that. Then come the
search of the desk and the work of the day. A list with nothing in it is left
out, so an empty day is short.

The [desk search](borrowing.md#prestar-y-recibir) is the main tool of the staff,
so it is the largest thing on Hoy and one key away on every other page. It asks
for a book or a person, never for a task, because the state of the copy already
says whether it is lent or received.

A late loan has a page of its own. The list says only what decides which case to
open, and the page tells its story as a timeline. Reportes shows its counts as
figures and the days or weeks as a chart, which has the same numbers as a table
for a screen reader.

The loans desk is built for the keyboard; its shortcuts are in
[borrowing](borrowing.md#loan-desk). Keyboard hints appear only where a keyboard
exists. Intake remembers the librarian's last category in the browser. After a
book is saved, a card shows the spine code and puts focus on _Registrar otro_.

## Guide

[`src/features/guide/`](../src/features/guide) teaches a librarian the work in
three steps, each one smaller than the last.

1. The welcome (`/bienvenida`) opens on the first visit to _Hoy_. Each step asks
   the person to do one thing in a practice panel, and the last one draws their
   figure for the team page. It can be skipped, and opened again from the guide.
2. The first steps on _Hoy_ are the same things done for real. The site marks
   each one from its own data, and the list goes away when all are done.
3. The guide (`/guia`) has a page for each job, for the day it is needed. A
   staff page links to the page that explains it.

The practice is the real interface. The components of the desk and of the room
take their actions from a context (`DeskActions`) or a prop (`RoomActions`), so
the guide gives them actions that change a desk in memory. A change to the real
component changes the practice too, and nothing in it reaches the database. Its
readers have addresses that cannot exist.

[`pages.ts`](../src/features/guide/pages.ts) lists the pages in reading order,
with who may read each and which staff pages it explains. The text is
`pages/{slug}.mdx`. To add a page, write the file and add it to `pages.ts` and
`contents.ts`; a test compares the three. In the text:

- Start with the steps, then a practice, then the cases (`Cases`, `Case`): what
  can happen and what to do.
- Name a button with its exact words, in bold.
- Never write a number that an admin can change. `LoanDays` and `HoldDays` read
  the loan rules.
- The repository is public. Leave out keys, phone numbers and names.

## Emails

An email looks like a page of the site in the light theme: the label _216_, the
title, the text and at most one button. Every email also carries the same words
as plain text.

There are three templates in [`src/lib/emails/`](../src/lib/emails), written in
[MJML](https://documentation.mjml.io). They share `head.mjml`, `band.mjml` (the
label and the title) and `footer.mjml`.

- `code.mjml` prints a code large enough to copy by eye.
- `notice.mjml` says what changed in an account and what to do if it was not
  them.
- `loan.mjml` is about one book, which has a row like the ones in _Mis libros_:
  its cover, its title and when it is due. The reminders and the answer to a
  request use it, through `bookMessage`. A book without a photo gets its
  generated binding.

`renderEmail` fills them. It replaces `{{name}}` with the escaped value, and
keeps a `{{#name}}…{{/name}}` block only when there is a value (`{{^name}}` when
there is none).

`bun run emails` compiles them to `templates.ts`, so MJML is not part of the
Worker. Run it after editing a `.mjml` file and commit both; a test fails when
they differ.

`head.mjml` and `loan.mjml` repeat the colours of `globals.css` as hex, because
mail clients read neither variables nor OKLCH. The emails name the font of the
site and load none, so most readers see Helvetica or Arial in its place. The
only thing an email loads is the photo of the book, from the site.

## Committed covers

`public/covers/<code>.webp` is the cover of the title with that code. The files
are in the repository, so the catalogue can be rebuilt without another site. The
[cover seed](database.md#seeds) links them to their titles.

`bun run cover <code> <file or URL>` writes one, as a WebP 400 pixels wide. The
site serves images as stored, so the stored size is what a reader downloads.

Look at every image before you commit it. Use the edition the library owns: a
title match alone picks wrong images. A clean image of that edition is better
than a photo with reflections. Straighten and crop a photo to the cover first. A
title page or a blank binding stays out, and the title shows the typographic
cover.

A photo a librarian uploads in the app goes to R2 and replaces the committed
cover for that title. `bun run cover --pull` copies those photos into
`public/covers/`.
