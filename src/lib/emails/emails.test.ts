import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { compileTemplates } from "./compile";
import { renderEmail } from "./render";

const loan = {
  title: "Aviso",
  greeting: "Hola, <b>Ana</b> & co:",
  book: "«Cálculo $& $1»",
  bookUrl: "https://x.test/books/1",
  photo: null,
  initial: "C",
  author: null,
  due: "Venció ayer",
  late: null,
  message: "Devuélvelo",
  hint: "{{url}}",
  action: "Ir",
  url: "https://x.test/a?b=1&c=2",
};

it("has templates.ts compiled from the current .mjml files", async () => {
  const committed = readFileSync(new URL("./templates.ts", import.meta.url), "utf8");
  expect(await compileTemplates(), "run `bun run emails`").toBe(committed);
});

it("fills every slot, and shows markup and `$` in a value as typed", () => {
  const html = renderEmail("loan", "forest", loan);

  expect(html).toContain("Hola, &lt;b&gt;Ana&lt;/b&gt; &amp; co:");
  expect(html).toContain("«Cálculo $&amp; $1»");
  expect(html).toContain('href="https://x.test/a?b=1&amp;c=2"');
  // The one left is the value of `hint`, which is text and not a slot.
  expect(html.match(/\{\{.*?\}\}/g)).toEqual(["{{url}}"]);
});

it("shows the photo of the book, or its binding when it has none", () => {
  const photo = "https://x.test/covers/A.webp";

  expect(renderEmail("loan", "forest", { ...loan, photo })).toContain(`src="${photo}"`);
  expect(renderEmail("loan", "forest", loan)).not.toContain("<img");
});
