# 216

[![CodeQL](https://github.com/Aula216/site/actions/workflows/codeql.yml/badge.svg)](https://github.com/Aula216/site/actions/workflows/codeql.yml)

Library catalogue and loan tracker for the physics undergrad library at UNMSM's
Faculty of Physical Sciences. It is a Next.js app on Cloudflare Workers with a
D1 database and R2 image storage. The interface is in Spanish.

## Get started

You need [mise](https://mise.jdx.dev), which installs Bun and Node. The database
and the image storage run in a local simulator.

```bash
mise install
bun install --frozen-lockfile
bun run dev
bun run db:seed
```

Run the last command in a second terminal. Then open <http://localhost:3000> and
sign in as `admin@unmsm.edu.pe` with the password `password123`, or as another
of the [demo accounts](docs/database.md#demo-data).

## What it does

- Readers search the catalogue, see whether a book is in, request it, renew it
  and book the room for a study group.
- Librarians lend and receive from a phone by the code on the spine, register
  books, print labels, take shifts and follow the late loans.
- Admins plan the term, set the loan rules, read reports and give roles.
- [Sam](docs/bot.md) does much of the same from WhatsApp, and AI assistants can
  read the catalogue through an [MCP server](docs/mcp.md).

## Documentation

- [Manual](docs/readme.md), which starts with the
  [architecture](docs/architecture.md)
- [Contributing](.github/contributing.md)

## License

[MIT](LICENSE).
