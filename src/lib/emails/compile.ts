import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import mjml2html from "mjml";
import { clothHex } from "./cloth";

const NAMES = ["code", "loan", "notice"] as const;

/**
 * The source of `templates.ts`. MJML runs here and not in the Worker, which gets plain HTML. It
 * accepts only a real colour, so the sources say navy and the `cloth` slot takes its place here.
 */
export async function compileTemplates(): Promise<string> {
  const compiled = await Promise.all(
    NAMES.map(async (name) => {
      const filePath = fileURLToPath(new URL(`./${name}.mjml`, import.meta.url));
      const { html } = await mjml2html(readFileSync(filePath, "utf8"), {
        filePath,
        ignoreIncludes: false,
        keepComments: false,
        validationLevel: "strict",
      });
      const dyed = html.replaceAll(clothHex.navy, "{{cloth}}");
      return `export const ${name} = ${JSON.stringify(dyed)};\n`;
    }),
  );
  return `// Written by \`bun run emails\` from the .mjml files. Do not edit.\n${compiled.join("")}`;
}
