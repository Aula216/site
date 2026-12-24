# Interface design

Every screen has one purpose and one primary action. The catalogue answers "is
it available". The book page answers it for one title and offers the request.
"Mis libros" shows what the reader has and what they saved. "Hoy" lends and
receives at the door and lists what the day asks for. The loans desk finds any
book that is out. "Por recuperar" follows the late ones. "Reportes" shows an
admin how a period went. Intake registers a book. The donors page thanks the
people who gave books and shows how to give one. What serves none of these is
not on the screen.

216 is a student-run physics library. Its readers look along a shelf on a phone
between classes, and its volunteers register books at a desk. The interface is
that shelf: covers in a grid, each subject in the colour of its bookcloth, and
near-grey surfaces around them. A single blue marks what can be acted on.

## Tokens

[`globals.css`](../src/app/globals.css) is the only file that holds a colour, a
font, a size, a shadow or a curve. It clears Tailwind's default palette, type
sizes, weights, radii, shadows, easings and container widths, so a class that
the file does not define does not exist. Components name a role (`bg-surface`,
`text-muted-foreground`, `shadow-raised`) and never a value.

The lint step enforces this with the `design-tokens/no-raw-values` rule
([`lint/design-tokens.js`](../lint/design-tokens.js)). It reports a string or a
style key in any linted file that holds a colour literal (hex, `rgb()`,
`oklch()` and the rest), a `font-family`, a `box-shadow`, an arbitrary pixel
value, or an arbitrary size, type, radius or curve such as `text-[1.125rem]`. An
arbitrary value may read a variable (`w-[var(--x)]`), and a `grid-cols-[…]` or
`grid-rows-[…]` template may name its track sizes, because a column width is
layout and not a token. The rule reads TypeScript and TSX; the `mdx` pages hold
prose only and are not linted.

### Typeface

Newsreader, a book serif, for page titles, section titles and the title on a
generated cover (`font-display`, weight 600). Figtree for everything else, in
weights 400 and 600. Geist Mono for what is read letter by letter: book and copy
codes, the ISBN and keycaps.

- A serif for titles, because most covers are generated, and a serif makes them
  look like printed bindings. A label, a control or a row never uses it.
- Two weights, because a third sits too close to either to be told apart at
  14px, and so adds a level without adding a meaning.
- Figtree, because it stays clear at 12 and 14px and covers Spanish accents and
  ñ. Newsreader is narrow, so a long title fits a cover at a readable size.

[`layout.tsx`](../src/app/layout.tsx) loads them with `next/font/google`. The
files are self-hosted, preloaded and use `font-display: swap` against a fallback
with adjusted metrics, so the swap moves no text. The font variables sit on
`<html>` because the theme resolves the font stacks there.

### Type scale

Seven steps with line heights on a 4px grid. The three small steps separate
roles under one body size (a code, a label, the text), and the four large ones
separate headings from each other. Tracking tightens from `lg` up, because large
type looks loose at the default.

| Step   | Size | Line height | Tracking | Used for                                       |
| ------ | ---- | ----------- | -------- | ---------------------------------------------- |
| `xs`   | 12px | 16px        | 0        | Codes, keycaps, badge text                     |
| `sm`   | 14px | 20px        | 0        | Titles on a shelf, metadata, labels, nav       |
| `base` | 16px | 24px        | 0        | Body text, buttons, fields                     |
| `lg`   | 20px | 24px        | −0.01em  | Section heading, author on the book page, lead |
| `xl`   | 24px | 28px        | −0.015em | Headings inside a document                     |
| `2xl`  | 32px | 40px        | −0.02em  | Page title on phones                           |
| `3xl`  | 40px | 48px        | −0.025em | Page title from 640px                          |

Body text is 16px at every width: it is the reading size, and iOS Safari zooms
into a field whose text is smaller. Headings balance their lines
(`text-wrap: balance`) and paragraphs avoid a lone last word
(`text-wrap: pretty`). The title on the book page and on a generated cover also
hyphenates (`hyphens: auto` under `lang="es"`), because it is set large in a
narrow column. Only words of 11 letters or more break. Counts and figures use
`tabular-nums`, so they line up in a column.

### Colour

Every colour is OKLCH. The neutrals and the accent share one hue (255, a
slightly violet blue). The neutrals carry a chroma of at most 0.008, so they are
almost grey and the covers and the cloths bring the colour. The scales keep the
step numbers of Radix Colors (1 and 2 are backgrounds, 3 to 5 fill an element, 6
to 8 are edges, 9 and 10 are solid, 11 and 12 are text) and define only the
steps a role reads.

There is one accent. It is the fill of the primary button, the colour of links
and the number on a step. A single colour that can be acted on lets a reader
find the next step without reading, and a blue is the colour a university reader
already reads as a link. Status colours (green, amber, red) mark a state and
never decorate: badges, the copy-state dot, request and loan states, field
errors, the danger button and error toasts. Each comes with an icon or a word,
so colour is never the only cue.

| Role               | Light               | Dark                | Step            |
| ------------------ | ------------------- | ------------------- | --------------- |
| `background`       | `oklch(.97 .002)`   | `oklch(.2 .003)`    | neutral 1       |
| `surface`          | `oklch(.995 .001)`  | `oklch(.24 .004)`   | neutral 2       |
| `raised`           | `oklch(.995 .001)`  | `oklch(.33 .005)`   | 2 / 5           |
| `sunken`           | `oklch(.935 .003)`  | `oklch(.27 .004)`   | neutral 3       |
| `pressed`          | `oklch(.9 .004)`    | `oklch(.33 .005)`   | neutral 5       |
| `border`           | `oklch(.88 .004)`   | `oklch(.34 .005)`   | neutral 6       |
| `input`            | `oklch(.62 .008)`   | `oklch(.58 .008)`   | neutral 8       |
| `muted-foreground` | `oklch(.44 .008)`   | `oklch(.79 .006)`   | neutral 11      |
| `foreground`       | `oklch(.2 .005)`    | `oklch(.95 .003)`   | neutral 12      |
| `primary`          | `oklch(.52 .165)`   | `oklch(.54 .17)`    | accent 9        |
| `primary-hover`    | `oklch(.47 .15)`    | `oklch(.48 .15)`    | accent 10       |
| `accent`           | `oklch(.44 .14)`    | `oklch(.8 .09)`     | accent 11       |
| `accent-soft`      | `oklch(.945 .025)`  | `oklch(.3 .07)`     | accent 3        |
| `success`          | `oklch(.42 .1 150)` | `oklch(.8 .14 150)` | text            |
| `warning`          | `oklch(.44 .09 70)` | `oklch(.82 .13 80)` | text            |
| `destructive`      | `oklch(.5 .17 25)`  | `oklch(.78 .13 25)` | text            |
| `scrim`            | 50% dark ink        | same                | Behind a dialog |

`success`, `warning` and `destructive` each have a `-soft` tint for the
background of a badge or an error. Dark mode follows `prefers-color-scheme`.
Dark surfaces get lighter as they rise, which is how a dark interface shows
height.

Every text pair passes WCAG AA in both themes, and a field's edge clears the 3:1
that WCAG asks of a control:

| Pair                                    | Light   | Dark    |
| --------------------------------------- | ------- | ------- |
| `foreground` on `background`            | 16.60:1 | 15.65:1 |
| `muted-foreground` on `sunken`          | 6.41:1  | 7.79:1  |
| `accent` on `surface`                   | 7.75:1  | 8.82:1  |
| `accent` on `accent-soft`               | 6.70:1  | 7.33:1  |
| `warning` on `background`               | 7.27:1  | 10.25:1 |
| `primary-foreground` on `primary`       | 5.35:1  | 4.91:1  |
| `primary-foreground` on `primary-hover` | 6.62:1  | 6.33:1  |
| `success` on `success-soft`             | 7.18:1  | 8.35:1  |
| `warning` on `warning-soft`             | 6.97:1  | 8.30:1  |
| `destructive` on `destructive-soft`     | 5.63:1  | 7.28:1  |
| `input` (field edge) on `background`    | 3.34:1  | 4.23:1  |

#### Bookcloth

Each subject has one of ten cloths (`cloth-navy`, `cloth-oxblood` and so on),
listed by category code in [`cloth.ts`](../src/components/catalogue/cloth.ts). A
subcategory wears the cloth of its subject. The cloth is the binding of a book
without a photo, the swatch in the list of subjects and the band at the top of a
subject or a book. Pages about no subject use navy. With 26 subjects some share
a cloth, so the name of the subject is always written beside it.

A book is the same object in either theme, so the cloths do not change with it.
The lettering, `cloth-ink`, reaches 5.85:1 on ochre, the lightest cloth, and
6.9:1 or more on the others.

### Space, shape and elevation

- Spacing is Tailwind's 4px unit, and layouts use 4, 8, 12, 16, 24, 32, 48 and
  64px. A page starts 24px under its band on phones and 32px from 640px. The
  content column is 76rem wide (`max-w-page`) with 16px gutters on phones and
  24px from 640px; the header, the band and the footer share it. Reading text is
  held to 40rem (`max-w-measure`), and narrow forms to 24rem (`max-w-sm`). Both
  start at the left edge of the column, under the logo and the title.
- Two radii, because every control, card and dialog is the same kind of rounded
  rectangle. `md` is 8px (buttons, fields, cards, lists, dialog, toast, the
  segmented track) and `sm` is 4px for what sits inside one (covers, keycaps,
  skeleton lines, the selected segment). `full` is for badges and dots.
- Elevation has three levels, and each starts with a one-pixel ring in `--edge`
  so a surface has an edge without a border. `shadow-raised` is for cards, lists
  and covers, `shadow-overlay` for a toast and `shadow-dialog` for a dialog. The
  shadow colour is the neutral hue at low lightness, never black, so a shadow
  looks like a darker patch of the page.
- Controls are 40px high (`h-control`) and 44px on touch screens
  (`pointer: coarse`). Fields are 44px at every width. Badges are 24px and sit
  inside a row, not as targets. A row's link stretches over the whole row, so
  the row is the target. The `pointer-fine:` variant shows hints that only make
  sense with a keyboard.
- Focus is a two-pixel outline in `foreground`, two pixels outside every
  focusable element. A blue ring would vanish beside the blue button. On a band
  the outline is `cloth-ink`. A row's link draws it inside the row.
- The first field of a page with one task has focus when the page opens
  (`LandingInput`). On a touch screen it does not, because the keyboard would
  cover the page. A field that a tap opens has focus everywhere.
- A touch has no hover, so everything that can be pressed answers the press: a
  button or a row changes its fill, and any other link fades to 70%. The grey
  flash of the browser is off.

### Motion

| Use                          | Duration | Easing                                 |
| ---------------------------- | -------- | -------------------------------------- |
| Colour and background change | 120ms    | `ease-out` `cubic-bezier(.23,1,.32,1)` |
| A button's press             | 120ms    | Same, to `scale(.97)`                  |
| Dialog and toast appear      | 180ms    | Same, from 4px lower and `scale(.97)`  |
| Overlay fade                 | 180ms    | Same                                   |
| Band changes cloth           | 200ms    | Same                                   |
| Toast disappears             | 120ms    | Same                                   |
| Skeleton pulse               | 2s loop  | `ease-in-out`, opacity 0.7 to 0.4      |

Motion confirms a response and never decorates, so nothing moves on its own
except a skeleton. A cover pressed on a shelf travels to its place on the book
page with a view transition, which shows that it is the same book. The loading
screen of the book already draws that cover and title (`rememberPressed`), so
the cover leaves at the press and not when the server answers. `src/app/(site)`
has no `loading.tsx` of its own: that screen would replace the shelf before the
cover could leave it. No other navigation moves: the page is replaced at once. A
transition on the whole page would slide it by the scroll distance, since the
links in the footer are pressed at the bottom and the next page opens at the
top. The curve starts fast and settles, which reads as a reply to a touch.
Results dim 150ms after a search starts, so a fast answer never flickers.
`prefers-reduced-motion` turns every animation and transition off.

## Primitives

[`src/components/ui`](../src/components/ui) holds what screens are built from:

- `Button` and `buttonVariants`: `primary` (one per screen), `secondary`
  (bordered), `quiet` (no edge until hover) and `danger`; text or `icon` shape;
  also applied to links. Hover and press change the fill by one step and press
  scales by 3%; disabled is half opacity and ignores the pointer, so it shows no
  hover state.
- `Field`, `Input`, `Select` and `Textarea`, with the label above and the hint
  or error under the field. An invalid field turns its edge `destructive`, and
  its message starts with an alert icon, so the cue is not colour alone.
- `FormError`, a destructive-tint sentence with an alert icon for a refusal that
  belongs to a whole form, such as _Credenciales inválidas_. A refusal of one
  field goes through `Field`.
- `Segmented`, a set of mutually exclusive filters on a sunken track. It is a
  fieldset of native radios, so it is one tab stop and the arrow keys move and
  select.
- `Disclosure`, a `details` whose summary is as tall as a control, with a
  chevron and an optional count, for detail few readers need. It opens in place
  and needs no script. Every folded section uses it.
- `Dialog`, a short task over the page it changes, with a title and a close
  button. On a phone it rises from the bottom edge, near the thumb.
- `Badge`, a soft-tinted pill in `neutral`, `accent`, `success`, `warning` or
  `destructive`, with an icon before the word.
- `Card`, a raised surface; `CardList` and `CardRow`, a raised list with a rule
  between rows. `rowLink`, the props that make one link cover its whole row so
  the row is one target without nesting other controls in a link.
- `Skeleton`, a pulsing block for a loading layout.
- `Empty`, a title, one sentence and at most one action. When it is the whole
  page, as for an error or a missing page, its title is the `h1`.
- `Band`, the bookcloth at the top of a page, which holds the page title. Its
  cloth runs up behind the header, so the two are one surface. `deep` darkens
  it, so a cover in the same cloth stands off it.
- `PageHead`, the band of a page about no subject: its title and at most two
  sentences, on the cloth of the house.
- `Page`, the width container, with `PageTitle` and `SectionTitle` for the
  headings in it. `Column` is the centred column under it; the header, the band
  and the footer use it too, so every edge lines up.
- `BackLink`, the arrow link above a title that leads one level up.
- `Pager`, the previous and next links under a list of pages.
- `Kbd`, a keycap for a shortcut hint. It is hidden on touch screens.
- `AlertDialog`, over Radix.
- `toast`, a function that confirms what happened, with at most one action such
  as an undo. One toast shows at a time and a newer one replaces it.
- `LandingInput`, an `Input` for the first field of a page with one task.
- `SearchBox`, the search field of the catalogue and of the desk: `/` puts the
  cursor in it and a button clears it.
- `ImageDropzone`, the file chooser of the cover manager. It takes files of up
  to 25 MB, since a photo is made smaller before it is sent.

[`Availability`](../src/components/catalogue/availability.tsx) is the one place
that words a title's state, as a badge: _Disponible_ or _2 de 3 disponibles_
(success, check), _No disponible_ (warning, clock) or _Sin ejemplares_ (neutral,
dash). The icon and the word carry the state, so colour never carries it alone.
On a shelf only a title that is out is marked, in words, so the exceptions stand
out. [`BookCover`](../src/components/catalogue/book-cover.tsx) keeps a fixed 2:3
ratio (`aspect-cover`) with the 4px radius and `shadow-raised`. A stored image
has a faint line inside its edge (`photo-edge`), so a white cover keeps its
shape. Without one it draws a binding in the cloth of the subject: a groove
beside the spine, the title, the author and the spine code on a label. As a
small thumbnail it shows only the title's first letter.

## Patterns

- State lives in the URL. Search, category, availability and the desk's query
  and page are search parameters, so back, reload and a shared link return to
  the same screen.
- Typing searches after a short pause. The previous results stay on screen,
  dimmed, until the new ones arrive. The first load of a page shows a skeleton
  in the shape of what is coming: a shelf of covers on the catalogue, the band,
  cover and title on a book, and the same shape on each of "Mis libros", the
  loans desk, intake and the about page.
- A decision with a safe reverse has no confirmation. Returning a loan shows a
  toast with _Deshacer_ for eight seconds. Deleting a book or a copy, which
  cannot be reversed, asks first.
- Detail that few readers need sits one step away: the copies behind
  _Ejemplares_, the note on a request behind _Añadir una nota_, the account
  form, past loans, the books behind each donor.
- An empty list says why and offers the next step, never more than one.
- Errors stay next to the thing that failed. A toast confirms what happened. A
  refused name, reason, book, copy, donor, location, photo, role or return shows
  as a `FormError` under its field or above its button, in the row it belongs
  to, and what the person typed stays in place. The one exception is the undo of
  a return, whose row is already gone. A page that fails to load shows an
  `Empty` with _Reintentar_.
- A request or loan shows its state as a badge with the sentence for the next
  step under it: _Esperando respuesta_ (warning, clock), _Listo para recoger_
  (success, check), _No aprobado_ and a loan's days overdue (destructive, X or
  alert). A loan that is on time has no badge, only the day to return it.

## Catalogue

The band holds the name of the open subject, or _Catálogo_, and the search.
Under it is the shelf: two covers in a row on a phone and five on a desktop.
From 1024px a list of subjects stands beside the shelf, each with its cloth and
its number of titles, and the open subject shows its divisions. Below that width
a select does the same job, because the list would push the shelf off the
screen. Staff also see the spine code under each title.

## Book page

The cover stands on the band and, from 640px, hangs over the page below it. The
title and author are on the band. Under it come the availability, the place on
the shelf or the day the book returns, and the primary action.

Under the book, _Más de_ and the category name show six other titles of the same
category as covers: those with a photo first, then the ones that follow on the
shelf. A reader whose title is lent, or is not quite the one they need, moves on
without going back to the search. They load after the book, so they never delay
it.

## Donors page

A reader lands on the donors page from the footer or from the about page, and a
person who might give a book lands there to see whether giving is worth it. The
page therefore does three things in order, and the list of names is the last and
calmest of them.

1. It thanks. The title is a sentence, and the lead says how many people gave
   how many copies of how many titles, what share of the collection that is and,
   once a donated copy has been lent, how many times they were borrowed. Every
   number is counted from the database and appears once.
2. It shows how to give: a card with three steps. Donors hold a name and an
   optional line and no contact data, so the steps are to bring the books to the
   ambiente 216, have the team register them, and be added to the list.
3. It lists the donors, most copies first. Each donor is one row with the name,
   and a count. A row is a `Disclosure` that opens in place to their line, if
   they left one, and the titles they gave, each a link to its book page. All
   names are visible, and the list stays short because the titles are folded.

With no donor the lead says that the first one will appear here, and the list is
an `Empty` that explains when names appear. On a desktop the card with the steps
stands beside the list. On a phone it comes first.

## Admin

The staff pages have a shell of their own
([`src/components/staff/`](../src/components/staff)), apart from the readers'
header and footer. Each page does one job, and its name is the same in the
navigation and in its title.

- From the `lg` breakpoint a cloth sidebar lists every page the role may open,
  in four groups: _Mostrador_, _Sala_, _Catálogo_ and _Administración_.
- Below it, a bar at the bottom holds the four pages used at the door and _Menú_
  (`/admin`), an index of all the pages with what each is for.
- `StaffPage` sets the title, one line of description and at most one main
  action. Titles start at the same left edge on every page. Forms and short
  lists keep the width of reading text, and tables and the week use all of it.
- A form that adds or changes one thing opens in a `Dialog`, so the list stays
  the page. On a phone the dialog rises from the bottom edge.

Hoy is built for a phone in one hand and a book in the other. The card at the
top says whether the room is open, and the lists under it are the work of the
day. On a desktop the lists stand beside the card. A list with nothing in it is
left out, so an empty day is one short line.

The loans desk is built for the keyboard; its shortcuts are in
[borrowing](borrowing.md#loan-desk). A destructive badge counts the overdue
loans. Keyboard hints appear only where a keyboard exists. Intake remembers the
librarian's last category in the browser. After a book is saved, a card shows
the spine code and puts focus on _Registrar otro_.

## Emails

An email looks like a page of the site in the light theme: a band of cloth from
edge to edge with the label _216_ and the title, then the text on the page, and
at most one button. Every email also carries the same words as plain text.

There are two templates in [`src/lib/emails/`](../src/lib/emails), written in
[MJML](https://documentation.mjml.io). They share `head.mjml`, `band.mjml` and
`footer.mjml`.

- `code.mjml` prints a code on a spine label, on the navy cloth.
- `loan.mjml` is about one book. Its band takes the cloth of the subject, and
  the book has a row like the ones in _Mis libros_: its cover, its title and
  when it is due. A book without a photo gets its generated binding.

`renderEmail` fills them. It replaces `{{name}}` with the escaped value, and
keeps a `{{#name}}…{{/name}}` block only when there is a value (`{{^name}}` when
there is none).

`bun run emails` compiles them to `templates.ts`, so MJML is not part of the
Worker. Run it after editing a `.mjml` file and commit both; a test fails when
they differ.

`head.mjml` and `cloth.ts` repeat the colours of `globals.css` as hex, because
mail clients read neither variables nor OKLCH. The emails name the fonts of the
site and load none, so most readers see Georgia and Helvetica or Arial in their
place. The only thing an email loads is the photo of the book, from the site.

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
