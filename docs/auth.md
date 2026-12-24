# Accounts and roles

Sign-in is built in `src/features/auth/`. There is no external identity
provider.

## Sign up and verify

1. `/auth/signup` takes a name, an email and a password of 8 to 255 characters.
   The password is checked against the Have I Been Pwned range API; a password
   found in a breach is refused. If that API is unreachable the check passes.
2. The account is created, a six-digit code valid for 10 minutes is stored, and
   the code is emailed.
3. The user is signed in and sent to `/auth/verify-email` to enter the code. It
   works in any browser where the account is signed in. The **Enviar otro
   código** button on that page sends a new code. See
   [Rate limits](#rate-limits) for how many codes are issued.

If the email cannot be sent, the account is deleted, the user is not signed in
and the form says the email could not be sent. The same address can sign up
again. A failed resend leaves the previous code valid.

## Email

[`mailer.ts`](../src/features/auth/core/mailer.ts) sends the verification and
password reset codes through the `EMAIL` binding of the Worker. Their look is in
[design](design.md#emails). The sender and the domain are described in
[deployment](deployment.md#email). When Cloudflare refuses a message, the send
fails and the error is logged without the code.

In development nothing is sent. Read the code in the `bun run dev` terminal:

```text
[email] To student@example.com: Tu código de verificación es 482913. Expira en 10 minutos.
```

## Password reset

`/auth/reset-password` takes an email. If an account has the address, the app
stores a reset session with a six-digit code valid for 10 minutes, emails the
code, and sets the `password_reset_session` cookie to a random token. The email
is sent after the response, so the page does not wait for the provider. If the
send fails, the error is logged and the session is deleted. The page answers the
same way, with a cookie, whether or not the account exists.

After the request, the same page asks for the emailed code and the new password.
The email carries no link. The code only works together with the
`password_reset_session` cookie of the browser that made the request. The new
password must be 8 to 255 characters and pass the same breach check as at
sign-up. Changing the password signs the account out of every session and marks
the email as verified, because the code reached it.

A person registered [at the door](borrowing.md#hoy), or added by an admin with
an address, has an account with no password, which no sign-in matches. This is
how they take it over.

A wrong code is refused the same way as an unknown or expired session. After 5
wrong codes in 10 minutes for an account, even the right code is refused until
the window ends. Asking for a new code does not reset the count.

## Sessions

A session is a random token in the `session` cookie (`httpOnly`, `SameSite=Lax`,
`Secure` when `NODE_ENV` is `production`). The database stores only its SHA-256
hash. A session lasts 30 days and renews when fewer than 15 days remain.
Passwords are hashed with PBKDF2-SHA256, 100,000 iterations, the most the
Workers runtime allows.

[`src/middleware.ts`](../src/middleware.ts) sets the cookie again, with a 30-day
lifetime, on every GET or HEAD that carries one. For other methods it answers
403 unless the `Origin` header matches `Host`.

## Rate limits

Limits are rows in the `rate_limit` table, shared by every Worker instance and
kept across restarts. Each decision is one SQL statement, and D1 runs statements
one at a time, so two simultaneous attempts cannot both take the last token.
Expired rows are deleted on the next attempt. Instances compare their own clocks
with the stored times, so the clocks need to agree to within about a second.

| Action                  | Limit                                                      |
| ----------------------- | ---------------------------------------------------------- |
| Sign in                 | 20 attempts per IP, refilling one per second.              |
| Sign in, per user       | Waits of 1, 2, 4, 8, 16, 30, 60, 180, 300 s between tries. |
| Sign up                 | 3 per IP, refilling one per 10 seconds.                    |
| Verification codes      | 3 per account in each 10-minute window.                    |
| Entering a verification | 5 tries per account in each 10-minute window.              |
| Password reset request  | 3 per IP, refilling one per 30 seconds.                    |
| Entering a reset code   | 5 tries per account in each 10-minute window.              |

The IP is the `cf-connecting-ip` header that Cloudflare sets, else `unknown`.
`x-forwarded-for` is not used, because the client can send any value. Sign-up
attempts count even when the form is then rejected. The per-user wait applies
only to emails that have an account, grows by one step on each try, stays at 300
seconds after the ninth, and clears on a successful sign-in or after 24 hours
without an attempt. A try inside the wait is refused even with the right
password.

The verification-code window opens at the first code issued for an account. When
it ends, the next request starts a new window of 3 codes.

## Roles

`user.role` is one of three values. Sign-up creates `user`.

| Role        | Can do                                                                                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`      | Browse, favorite, request and renew loans, edit own name.                                                                                                            |
| `librarian` | Everything a user can, plus manage books, lend, receive, take shifts and recover late books.                                                                         |
| `admin`     | Everything a librarian can, plus delete books, plan shifts, set the loan rules, extend or close late loans, read reports and the log of changes, set roles, suspend. |

Code asks for a permission and never for a role.
[`permissions.ts`](../src/features/auth/permissions.ts) is the only file that
says which role holds which permission. A person who is suspended or whose email
is not verified holds none.

Permissions are enforced in server actions by three wrappers in
[`protected-action.ts`](../src/features/auth/protected-action.ts).
`protectedAction` takes a permission. `publishingAction` does too, and purges
the public pages after a success; every change to a book, an image, a location,
a donor, a loan or the calendar uses it. `authenticatedAction` asks only for a
verified account that is not suspended. A wrapper checks the session and the
permission before it validates the input. The [bot](bot.md) has no session: it
proves itself with a token, and each command asks for the permission of the
person who wrote it, by the same rule. `/hoy` and the pages under `/admin` call
`requirePermissionPage` and send anyone without the permission to the home page.
Each page asks for the permission of its own job, so the people list on
`/admin/people` opens only for an admin.

No role acts before its email is verified, because anyone can sign up with any
address. The wrapper refuses an unverified caller with the `unverified` code.
The profile page ("Mis libros") sends an anonymous visitor to `/auth/signin` and
an unverified account to `/auth/verify-email`; the book page links an unverified
account there from the loan request panel. Reads that anyone may call
(`getBooks`, `getBookById` and the home page) show an unverified account the
same view as a visitor, without its favorites, and the book page hides staff
controls from it.

A wrapped action never throws to the browser. Production Next.js replaces the
message of a thrown error, so the wrapper returns a result: `Ok(value)`, or
`Err({ code, message })` with the code `unauthorized`, `forbidden`,
`unverified`, `invalid` or `failed`. Services throw `UserError` for failures the
user should read, and the wrapper passes its Spanish message on. Any other error
is logged and shown as a generic message.

Nobody changes their own role or suspends themselves, and the last active admin
cannot be demoted or suspended. A suspension is the date in `user.suspended_at`.
The person keeps their role, can still sign in and browse, and gets the role
back when the suspension is lifted.

Emails are stored trimmed and in lower case, so `Ana@` and `ana@` are one
account.

After a sign-in a person lands on the home page. The book page links to
`/auth/signin?next=/books/<id>`, and that person lands on the book. `returnPath`
accepts only the path of a book, so a link cannot send anyone to another site.

The sign-in, sign-up, verification and reset actions in
`src/features/auth/actions/` do not use the wrappers. They run before there is a
role to check.

Readers and staff have a site each. The readers' site adds two things for staff:
in the header the link **Panel**, with the number of things that wait, and on
the page of a book _Editar libro_ and the status of each copy. The panel is
`/hoy` and everything under `/admin`. Its navigation lists the pages that the
role may open ([`nav.ts`](../src/components/staff/nav.ts)).

Every signed-in user, staff included, has **Mis libros** (`/profile`) and **Mi
cuenta** (`/account`). There they change their name, the only field a person can
edit, and sign out.

### Librarians without an account

An admin adds a librarian in **Personas** with a name alone, so that the usual
week can hold people who have not signed up. Such a person has turns and nothing
else: they cannot sign in, borrow or get mail. The `email` column is unique and
required, so it holds their own id until there is an address, and
`publicUserColumns` in [`repository.ts`](../src/features/users/repository.ts)
reads that as no address.

Later the admin writes the address. If nobody uses it, the person takes the
account over with a password reset. If it belongs to an account, that account
gets the turns, the past changes and the role, and the added person is deleted.
The two cannot be joined while their turns collide. Once somebody has a
password, only they can change their name.

## Log of changes

Every change that staff make writes a row in `events`: who, when, what, and the
values before and after. That covers books, copies, photos, places, donors,
loans, shifts, attendance, the loan rules, roles and suspensions, on the site or
through the [bot](bot.md).

`/admin/changes`, **Registro de cambios**, shows the log to admins, the newest
first, 50 rows to a page. It can be narrowed to one area or one person, and the
filter is in the URL. Nobody can edit or delete a row from the site. A new kind
of event needs its sentence in [`kinds.ts`](../src/features/changes/kinds.ts).
