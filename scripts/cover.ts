import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { siteConfig } from "../src/config/site";
import register from "../src/lib/db/seeds/catalogue.json";
import { coverFile } from "../src/lib/db/seeds/covers";

const USAGE = `Usage: bun run cover <code> <file or URL>
       bun run cover --pull

Writes a title's cover to public/covers, at the size the site shows. With --pull it copies the
photos librarians uploaded in production, so a rebuilt database keeps them.`;

/** Twice the widest cover on screen. Images are served as stored, without resizing. */
const COVER_WIDTH = 400;

const registered = new Set(register.books.map((book) => book.code));

async function read(source: string) {
  if (!/^https?:/.test(source)) return readFile(source);
  const response = await fetch(source, { signal: AbortSignal.timeout(40_000) });
  if (!response.ok) throw new Error(`${source} respondió ${response.status}.`);
  return Buffer.from(await response.arrayBuffer());
}

async function writeCover(code: string, source: string) {
  if (!registered.has(code)) throw new Error(`El registro no tiene el código ${code}.`);
  await sharp(await read(source))
    .rotate()
    .resize({ width: COVER_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(coverFile(code));
  console.log(`${code}: ${coverFile(code)}`);
}

function uploadedCovers() {
  const query = "SELECT code, image_url FROM books WHERE image_url LIKE '/media/%' ORDER BY code";
  const output = execFileSync(
    "bunx",
    ["wrangler", "d1", "execute", "DB", "--remote", "--json", "--command", query],
    { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
  );
  const [{ results }] = JSON.parse(output) as [{ results: { code: string; image_url: string }[] }];
  return results;
}

async function pull() {
  const covers = uploadedCovers();
  for (const { code, image_url } of covers) {
    try {
      await writeCover(code, siteConfig.url + image_url);
    } catch (error) {
      console.error(`${code}: ${error instanceof Error ? error.message : error}`);
      process.exitCode = 1;
    }
  }
  console.log(`Portadas subidas en producción: ${covers.length}.`);
}

async function main() {
  const { values, positionals } = parseArgs({
    options: { pull: { type: "boolean", default: false } },
    allowPositionals: true,
  });
  if (values.pull) return pull();
  const [code, source] = positionals;
  if (!code || !source) throw new Error(USAGE);
  await writeCover(code, source);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
