# 216

[![CodeQL](https://github.com/Aula216/site/actions/workflows/codeql.yml/badge.svg)](https://github.com/Aula216/site/actions/workflows/codeql.yml)

Library catalogue and loan tracker for the physics undergrad library at UNMSM's
Faculty of Physical Sciences. It is a Next.js app on Cloudflare Workers with a
D1 database and R2 image storage. The interface is in Spanish.

Readers browse and search books, favorite them and request loans. Librarians
lend and receive books and manage the catalogue. Admins also manage user roles.

## Get started

You need [mise](https://mise.jdx.dev). It installs Bun and Node at the versions
`mise.toml` pins. There is no database to install: local development runs D1 and
R2 in the Workers runtime simulator, and keeps their state in `.wrangler/state`.

```bash
mise install
bun install --frozen-lockfile
bun run dev
bun run db:seed
```

`bun run dev` applies the migrations in [`migrations/`](migrations) to the local
database, then starts Next.js. `bun run db:seed` adds three demo accounts and
the librarians' catalogue to that database, and is safe to repeat.

Open <http://localhost:3000> and sign in as `admin@unmsm.edu.pe` with the
password `password123`. Demo accounts are listed in
[the database page](docs/database.md#demo-data). To start over, delete
`.wrangler/state`.

## What you can do

- Search the catalogue by title, author or copy code, filter by category and
  availability, and see on the result whether a book is available. Titles
  without a stored image receive a generated typographic cover.
- Favorite books and request a loan with a note. "Mis libros" shows the
  requests, loans and favorites of a reader.
- Lend and receive at the door as a librarian, from a phone, by the code on the
  spine. A person without an account is registered with a name and an email.
- Set aside the copy a reader asked for, or refuse the request with a reason
  they see. Find any book that is out, the overdue ones first.
- Register titles and their physical copies (each with a code for the spine, a
  place, a donor and a condition), edit them and upload cover images as a
  librarian.
- Rebuild the whole catalogue, covers included, from this repository.
- Manage locations and donors as a librarian, and change user roles (which
  includes suspending) as an admin, under Ajustes.
- Sign up and confirm the account with a six-digit code, and reset a password
  with an emailed code. If the email cannot be sent, the signup is not created.

## Documentation

- [Manual](docs/readme.md): database, catalogue, configuration, deployment,
  accounts and roles, borrowing.
- [Architecture](docs/architecture.md): the code map.
- [Design](docs/design.md): the public interface system and cover pipeline.
- [Contributing](.github/contributing.md): setup, checks and conventions.

## License

[MIT](LICENSE).
