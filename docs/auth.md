# Accounts and roles

Sign-in is built in `src/features/auth/`. There is no external identity
provider.

## Sign up

`/auth/signup` takes a name, an address of the school and a password. Then a
six-digit code arrives by email and the person enters it in any browser where
they are signed in. If the email cannot be sent, the account is deleted and the
same address can sign up again.

Only an address that ends in `@unmsm.edu.pe` can have an account.
[`email.ts`](../src/features/auth/core/email.ts) holds the rule, and it is asked
wherever an account gets an address. An account from before the rule keeps its
address. Addresses are stored trimmed and in lower case.

A password has 8 to 255 characters and is refused when the Have I Been Pwned API
knows it. If that API does not answer, the check passes. Passwords are hashed
with PBKDF2-SHA256, 100,000 iterations, the most the Workers runtime allows.

In development no email is sent. Read the code in the `bun run dev` terminal:

```text
[email] To student@example.com: Tu código de verificación es 482913. Expira en 10 minutos.
```

## Password reset

`/auth/reset-password` takes an email and answers the same way whether or not an
account has it. The code it sends works only with the `password_reset_session`
cookie of the browser that asked, and the email carries no link. A new password
closes every other session. Passkeys stay.

This is also how a person takes over an account that somebody else made for
them, [at the door](borrowing.md#hoy) or in **Personas**. Such an account has no
password, and no sign-in matches it.

## Passkeys

A person can sign in with the fingerprint, face or PIN of their device
([`passkeys.ts`](../src/features/auth/core/passkeys.ts)). They add it in Mi
cuenta, and the password keeps working. Every answer needs a challenge that is
tied to the browser by a cookie and deleted by the first answer. The device must
check the person: a key that only proves presence is refused.

A passkey belongs to the host that made it. If the site moves to another domain,
everybody signs in with the password and adds a passkey again.

## Mi cuenta

`/account` changes the name, the email, the password, the passkeys, the linked
[WhatsApp](bot.md#linking-an-account), the open sessions and what the team page
says. The computers of the faculty are shared, so an open session does not prove
who is at the keyboard: a new email, password or passkey asks for the password.
The address gets a notice of each, and the notice of a new email goes to the old
one.

The team deletes an account when its owner asks, since loans may still hang from
it.

## Sessions

A session is a random token in the `session` cookie (`httpOnly`, `SameSite=Lax`,
`Secure` in production), and the database stores only its SHA-256 hash. It lasts
30 days and renews when fewer than 15 remain.

[`src/middleware.ts`](../src/middleware.ts) refreshes the cookie on a read. It
refuses any other method unless `Origin` matches `Host`.

After a sign-in `next` leads back to the book or the page the person came from.
`returnPath` accepts only paths it knows, so a link cannot send anyone to
another site.

## Rate limits

Limits are rows in `rate_limit`, shared by every Worker instance. Each decision
is one SQL statement, so two attempts cannot both take the last token.

| Action                  | Limit                                                      |
| ----------------------- | ---------------------------------------------------------- |
| Sign in                 | 20 attempts per IP, refilling one per second.              |
| Typing the password     | Waits of 1, 2, 4, 8, 16, 30, 60, 180, 300 s between tries. |
| Sign in with a passkey  | 30 challenges per IP, refilling one per second.            |
| Sign up                 | 3 per IP, refilling one per 10 seconds.                    |
| Verification codes      | 3 per account in each 10-minute window.                    |
| Entering a verification | 5 tries per account in each 10-minute window.              |
| Password reset request  | 3 per IP, refilling one per 30 seconds.                    |
| Entering a reset code   | 5 tries per account in each 10-minute window.              |

The IP is the `cf-connecting-ip` header that Cloudflare sets. `x-forwarded-for`
is not used, because the client can send any value. The wait for the password is
one per account. It clears when the password is right or after 24 hours, and a
try inside it is refused even with the right password. Asking for a new reset
code does not reset the count.

## Roles

| Role        | Can do                                                                                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`      | Browse, favorite, request and renew loans, edit own account.                                                                                                         |
| `librarian` | Everything a user can, plus manage books, lend, receive, take shifts and recover late books.                                                                         |
| `admin`     | Everything a librarian can, plus delete books, plan shifts, set the loan rules, extend or close late loans, read reports and the log of changes, set roles, suspend. |

Nobody changes their own role or suspends themselves, and the last active admin
cannot be demoted or suspended. A suspended person can sign in and browse, and
gets the role back when the suspension is lifted.

### Permissions

Code asks for a permission and never for a role.
[`permissions.ts`](../src/features/auth/permissions.ts) is the only file that
says which role holds which. A person who is suspended or whose email is not
verified holds none.

Every server action that changes data uses a wrapper from
[`protected-action.ts`](../src/features/auth/protected-action.ts), except the
ones that sign a person in:

- `protectedAction` takes a permission.
- `publishingAction` does too, and purges the
  [public pages](architecture.md#the-public-page-cache). Use it for what they
  show.
- `authenticatedAction` asks for a verified account that is not suspended.

A wrapped action never throws to the browser, since Next.js replaces the message
of a thrown error in production. It returns `Ok(value)` or
`Err({ code, message })`. A service throws `UserError` for what the person
should read, and any other error is logged and shown as a generic message.

A staff page calls `requirePermissionPage` with the permission of its own job.
[Sam](bot.md) has no session, and each command asks for the permission of the
person who wrote it.

## Librarians without an account

**Personas** makes a reader a librarian. Somebody who has no account is added
with a name alone, so that the usual week can hold them. They have turns and
nothing else. The `email` column is required, so it holds their own id until
there is an address (`publicUserColumns` in
[`repository.ts`](../src/features/users/repository.ts)).

Later the admin writes the address. If it belongs to an account, that account
gets the turns, the past changes and the role, and the added person is deleted.
The two cannot be joined while their turns collide. Whoever becomes a librarian
and has an address gets an email that leads to the [welcome](design.md#guide).

## Log of changes

Every change that staff make, on the site or through Sam, writes a row in
`events`: who, when, what, and the values before and after. **Registro de
cambios** (`/admin/changes`) shows it to admins, and nobody can edit it from the
site. A new kind of event needs its sentence in
[`kinds.ts`](../src/features/changes/kinds.ts).
