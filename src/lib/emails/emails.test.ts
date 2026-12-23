import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { compileTemplates } from "./compile";
import { renderEmail } from "./render";

it("has templates.ts compiled from the current .mjml files", async () => {
  const committed = readFileSync(new URL("./templates.ts", import.meta.url), "utf8");
  expect(await compileTemplates(), "run `bun run emails`").toBe(committed);
});

it("fills every slot, and shows markup and `$` in a value as typed", () => {
  const html = renderEmail("notice", {
    title: "Aviso",
    greeting: "Hola, <b>Ana</b> & co:",
    message: "«Cálculo $& $1»",
    hint: "{{url}}",
    action: "Ir",
    url: "https://x.test/a?b=1&c=2",
  });

  expect(html).toContain("Hola, &lt;b&gt;Ana&lt;/b&gt; &amp; co:");
  expect(html).toContain("«Cálculo $&amp; $1»");
  expect(html).toContain('href="https://x.test/a?b=1&amp;c=2"');
  // The one left is the value of `hint`, which is text and not a slot.
  expect(html.match(/\{\{\s*\w+\s*\}\}/g)).toEqual(["{{url}}"]);
});
