import { parseArgs } from "node:util";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import sharp from "sharp";
import { getPlatformProxy, unstable_readConfig } from "wrangler";
import { addBookImageRecord } from "../src/features/books/repository";
import type { Database } from "../src/lib/db";
import * as schema from "../src/lib/db/schema";
import { getFileKey, getFileUrl } from "../src/lib/storage";
import { remoteBucket, remoteDatabase, runCf, type ObjectBucket } from "./cloudflare-remote";
import covers from "./covers.json";

const USAGE = `Usage: bun run covers:fetch [--remote] [--replace] [--dry-run]

Downloads the covers listed in scripts/covers.json and stores them in R2 and the database.
Without --remote it uses the local database and bucket. With --remote it uses production through
the cf CLI. Titles that have a cover are skipped unless --replace is given. With --dry-run it
downloads and prints what it would write, and writes nothing.`;

const USER_AGENT = "library-cover-fetcher/1.0";
const DOWNLOAD_TIMEOUT_MS = 40_000;
const PARALLEL_BOOKS = 4;

/** Twice the widest cover on screen. Images are served as stored, without resizing. */
const COVER_WIDTH = 400;

/** `openlibrary:<cover id>` or `archive:<item identifier>`. */
type CoverSource = string;

function downloadUrl(source: CoverSource) {
  const separator = source.indexOf(":");
  const provider = source.slice(0, separator);
  const id = encodeURIComponent(source.slice(separator + 1));
  if (provider === "openlibrary")
    return `https://covers.openlibrary.org/b/id/${id}-L.jpg?default=false`;
  if (provider === "archive") return `https://archive.org/download/${id}/page/cover_w500.jpg`;
  throw new Error(`Fuente de portada desconocida: ${source}`);
}

/** The key names the source, so a second run recognises a cover it already stored. */
function coverKey(code: string, source: CoverSource) {
  return `book-images/${code}-${source.replace(/[^\w.-]+/g, "-")}.webp`;
}

async function downloadCover(source: CoverSource, fetcher: typeof fetch) {
  const response = await fetcher(downloadUrl(source), {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${source} respondió ${response.status}.`);
  return sharp(await response.arrayBuffer())
    .resize({ width: COVER_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
}

export interface CoverFetchOptions {
  /** Book code to cover source. */
  sources: Record<string, CoverSource>;
  bucket: ObjectBucket;
  db: Database;
  fetcher?: typeof fetch;
  replace?: boolean;
  dryRun?: boolean;
}

export async function fetchCovers({
  sources,
  bucket,
  db,
  fetcher = fetch,
  replace = false,
  dryRun = false,
}: CoverFetchOptions) {
  const books = await db
    .select({
      id: schema.books.id,
      code: schema.books.code,
      title: schema.books.title,
      imageUrl: schema.books.imageUrl,
    })
    .from(schema.books);
  const pending = books.filter(({ code, imageUrl }) => {
    if (!sources[code]) return false;
    return !imageUrl || (replace && imageUrl !== getFileUrl(coverKey(code, sources[code])));
  });
  const result = { stored: 0, failed: 0, total: pending.length };

  async function store(book: (typeof pending)[number]) {
    const source = sources[book.code];
    const key = coverKey(book.code, source);
    const image = await downloadCover(source, fetcher);
    if (dryRun) {
      console.log(`Se guardaría la portada de «${book.title}» (${book.code}) desde ${source}.`);
      return;
    }
    await bucket.put(key, image, { httpMetadata: { contentType: "image/webp" } });
    let attached: boolean;
    try {
      attached = await addBookImageRecord(
        { bookId: book.id, imageUrl: getFileUrl(key), isCover: true, displayOrder: 0 },
        db,
      );
    } catch (error) {
      await bucket.delete(key);
      throw error;
    }
    if (!attached) throw new Error("El título ya tiene esta imagen y usa otra como portada.");
    if (book.imageUrl) await removeImage(book.id, book.imageUrl);
    result.stored++;
  }

  async function removeImage(bookId: string, imageUrl: string) {
    await db
      .delete(schema.bookImages)
      .where(and(eq(schema.bookImages.bookId, bookId), eq(schema.bookImages.imageUrl, imageUrl)));
    const key = getFileKey(imageUrl);
    if (key) await bucket.delete(key);
  }

  const queue = pending.values();
  async function storeFromQueue() {
    for (const book of queue) {
      try {
        await store(book);
      } catch (error) {
        console.error(`No se pudo guardar la portada de «${book.title}» (${book.code}):`, error);
        result.failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: PARALLEL_BOOKS }, storeFromQueue));
  return result;
}

async function connect(remote: boolean) {
  if (!remote) {
    const proxy = await getPlatformProxy<CloudflareEnv>({ envFiles: [] });
    return {
      db: drizzle(proxy.env.DB, { schema }),
      bucket: proxy.env._216_storage,
      target: "local",
      close: () => proxy.dispose(),
    };
  }
  const config = unstable_readConfig({ config: "wrangler.jsonc" }) as {
    d1_databases: Array<{ binding: string; database_name?: string; database_id?: string }>;
    r2_buckets: Array<{ binding: string; bucket_name?: string }>;
  };
  const database = config.d1_databases.find((item) => item.binding === "DB");
  const bucket = config.r2_buckets.find((item) => item.binding === "_216_storage");
  if (!database?.database_id || !bucket?.bucket_name)
    throw new Error("wrangler.jsonc binds no DB database or _216_storage bucket.");
  return {
    db: remoteDatabase(runCf, database.database_id) as unknown as Database,
    bucket: remoteBucket(runCf, bucket.bucket_name),
    target: `producción (D1 ${database.database_name}, R2 ${bucket.bucket_name})`,
    close: async () => {},
  };
}

async function main() {
  const { values } = parseArgs({
    options: {
      remote: { type: "boolean", default: false },
      replace: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) return console.log(USAGE);
  const { db, bucket, target, close } = await connect(values.remote);
  try {
    const dryRun = values["dry-run"];
    console.log(`Destino: ${target}${dryRun ? " (simulacro: no se escribe nada)" : ""}.`);
    const result = await fetchCovers({
      sources: covers,
      db,
      bucket,
      replace: values.replace,
      dryRun,
    });
    console.log(
      `Portadas pendientes: ${result.total}. Guardadas: ${result.stored}. ` +
        `Errores: ${result.failed}.`,
    );
    if (result.failed) process.exitCode = 1;
  } finally {
    await close();
  }
}

if (import.meta.main)
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
