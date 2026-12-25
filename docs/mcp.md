# MCP server

`/mcp` lets an AI assistant read the catalogue and the opening hours. It needs
no account and changes nothing. It speaks the
[Model Context Protocol](https://modelcontextprotocol.io) over HTTP.

Add it to a client by its address. In Claude Code:

```sh
claude mcp add --transport http biblioteca-216 https://216.empirical.workers.dev/mcp
```

With `bun run dev`, the address is `http://localhost:3000/mcp`.

## Tools

| Tool             | Input                               | Answer                                                               |
| ---------------- | ----------------------------------- | -------------------------------------------------------------------- |
| `search_books`   | `query`                             | Up to 20 books by title, author or code. Forgives a misspelled word. |
| `list_subjects`  | none                                | The subjects, their codes and how many books each has.               |
| `browse_subject` | `subject`, `available_only`, `page` | The books of a subject, a page at a time.                            |
| `get_book`       | `code`                              | A book and the state, shelf and due date of each copy.               |
| `get_visit_info` | none                                | Whether the room is open, its hours, its place and the loan rules.   |

A book comes with the address of its page. To borrow it, the person opens that
page and signs in.

## Limits

- The tools only read. None can borrow, reserve or renew.
- No answer names a reader, a donor or a volunteer.
  [`service.ts`](../src/features/mcp/service.ts) picks each field, and the
  schemas in [`schemas.ts`](../src/features/mcp/schemas.ts) refuse any other.
- The route reads no cookie, so a session gives an assistant nothing more.
- Arguments outside the schema are refused, and so is a request over 16 KB.
- Each network can make about 60 calls in a minute. The limit is the `MCP_CALLS`
  [binding](configuration.md#cloudflare-bindings), which counts in each
  Cloudflare location. It reacts some seconds late, so a short burst can pass.
  An IPv6 network is a /64.
- A page of another site cannot call it: [`middleware.ts`](../src/middleware.ts)
  refuses its `Origin`. A program that sends no `Origin` passes, on this path
  only.
- An unexpected failure goes to the log of the Worker. The caller reads only
  that the library cannot answer.

## Adding a tool

1. Write its input and output in `schemas.ts` with `z.strictObject`.
2. Write the read in `service.ts`. Name every field of the answer.
3. Register it in [`server.ts`](../src/features/mcp/server.ts) inside
   `answer()`, which applies the limit.
4. Add it to the list in [`mcp.test.ts`](../src/features/mcp/mcp.test.ts).
